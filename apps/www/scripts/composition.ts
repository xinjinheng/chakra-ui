import { consola } from "consola"
import { findUpSync } from "find-up"
import { ensureDirSync } from "fs-extra"
import { readFileSync, readdirSync } from "node:fs"
import { writeFile } from "node:fs/promises"
import { basename, extname, join } from "node:path"
import { errorHandler } from "../utils/error-handler"

function getBaseDirectory() {
  const dir = findUpSync("compositions", { type: "directory" })
  if (!dir) throw new ReferenceError("Could not find compositions directory")
  return dir
}

function getWwwOutput() {
  const dir = findUpSync("public", { type: "directory" })
  if (!dir) throw new ReferenceError("Could not find public directory")
  return dir
}

function getImports(content: string) {
  const imports = new Set<string>()
  const matches = Array.from(content.matchAll(/from ["'](.+)["']/g))
  for (const match of matches) {
    imports.add(match[1])
  }
  return imports
}

function isNpmDependency(dependencies: string[], _import: string) {
  return dependencies.some((dep) => _import.includes(dep))
}

function isFileDependency(_import: string) {
  return _import.startsWith(".") || _import.startsWith("compositions/ui")
}

function resolveDependency(specifier: string, dependencies: string[]) {
  let result = dependencies.find((dependency) => specifier === dependency)
  if (result) return result
  const matches = Array.from(specifier.matchAll(/(.+?)\//g))
  if (matches.length) result = matches[0][1]
  return result
}

function getDependencies(imports: Set<string>, dependencies: string[]) {
  const fileDependencies = new Set<string>()
  const npmDependencies = new Set<string>()

  for (const _import of Array.from(imports)) {
    if (isNpmDependency(dependencies, _import)) {
      const resolved = resolveDependency(_import, dependencies)
      npmDependencies.add(resolved!)
    } else if (isFileDependency(_import)) {
      fileDependencies.add(_import)
    }
  }

  return { npmDependencies, fileDependencies }
}

const setFileExtension = (file: string, ext: string) =>
  basename(file, extname(file)) + ext

const excludedDependencies = ["@chakra-ui/react", "react", "react-dom"]

const camelCase = (str: string) => str.charAt(0).toUpperCase() + str.slice(1)

const getFileName = (file: string) => basename(file, extname(file))

const getComponentName = (file: string) =>
  getFileName(file).split("-").map(camelCase).join("")

async function main() {
  const dir = errorHandler.executeWithCatch(() => getBaseDirectory(), { file: "compositions directory" })
  const publicDir = errorHandler.executeWithCatch(() => getWwwOutput(), { file: "public directory" })

  if (!dir || !publicDir) {
    consola.error("Failed to find required directories")
    return
  }

  // 读取 package.json
  const pkgJsonContent = errorHandler.executeWithCatch(
    () => readFileSync(join(dir, "package.json"), "utf-8"),
    { file: join(dir, "package.json") }
  )

  if (!pkgJsonContent) {
    consola.error("Failed to read package.json")
    return
  }

  // 解析 package.json
  const pkgJson = errorHandler.executeWithCatch(
    () => JSON.parse(pkgJsonContent),
    { file: join(dir, "package.json") }
  )

  if (!pkgJson?.dependencies) {
    consola.error("Failed to parse dependencies from package.json")
    return
  }

  const dependencies = Object.keys(pkgJson.dependencies).filter(
    (dep) => !excludedDependencies.includes(dep),
  )

  const srcDir = join(dir, "src", "ui")
  
  // 读取 src 目录下的文件
  const files = errorHandler.executeWithCatch(
    () => readdirSync(srcDir, { encoding: "utf-8" }),
    { file: srcDir }
  )

  if (!files) {
    consola.error("Failed to read files from src directory")
    return
  }

  // 设置总操作数
  errorHandler.setTotal(files.length)

  const result = []
  
  for (const file of files) {
    const filePath = join(srcDir, file)
    
    // 读取文件内容
    const content = errorHandler.executeWithCatch(
      () => readFileSync(filePath, "utf-8"),
      { file: filePath }
    )
    
    if (!content) {
      errorHandler.showProgress()
      continue
    }
    
    try {
      const imports = getImports(content)
      const { npmDependencies, fileDependencies } = getDependencies(imports, dependencies)
      
      result.push({
        path: join(publicDir, "compositions", setFileExtension(file, ".json")),
        data: {
          type: "composition",
          npmDependencies: Array.from(npmDependencies),
          fileDependencies: Array.from(fileDependencies),
          id: getFileName(file),
          file: { name: file, content: content.replace("compositions/ui", ".") },
          component: getComponentName(file),
        },
      })
    } catch (error) {
      errorHandler.executeWithCatch(() => { throw error; }, { file: filePath })
    }
    
    // 显示进度
    errorHandler.showProgress()
  }

  // 添加索引文件
  if (result.length > 0) {
    result.push({
      path: join(publicDir, "compositions", "index.json"),
      //@ts-expect-error
      data: result.map(({ data }) => ({
        type: data.type,
        id: data.id,
        file: data.file.name,
        component: data.component,
        npmDependencies: data.npmDependencies,
        fileDependencies: data.fileDependencies,
      })),
    })
  }

  ensureDirSync(join(publicDir, "compositions"))

  const promises = result.map(({ path, data }) => {
    const content = errorHandler.executeWithCatch(
      () => JSON.stringify(data, null, 2),
      { file: path }
    )
    
    if (!content) return Promise.resolve(null)
    
    return errorHandler.executeWithRetry(
      () => writeFile(path, content),
      { file: path, timeout: 10000 }
    )
  })

  await Promise.all(promises)
  
  // 显示错误汇总报告
  errorHandler.showErrorReport()
  
  if (result.length > 0) {
    consola.success("Composition files generated 🎉. Happy coding!")
  } else {
    consola.warn("No composition files were generated")
  }
}

main().catch((err) => {
  errorHandler.executeWithCatch(() => { throw err; })
  process.exit(1)
})
