import { consola } from "consola"
import { findUpSync } from "find-up"
import { ensureDirSync } from "fs-extra"
import { readFileSync, readdirSync } from "node:fs"
import { writeFile } from "node:fs/promises"
import { basename, extname, join } from "node:path"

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
  const dir = getBaseDirectory()
  const publicDir = getWwwOutput()

  let pkgJsonContent: string
  let dependencies: string[] = []

  try {
    pkgJsonContent = readFileSync(join(dir, "package.json"), "utf-8")
    dependencies = Object.keys(JSON.parse(pkgJsonContent).dependencies || {}).filter(
      (dep) => !excludedDependencies.includes(dep),
    )
  } catch (error) {
    consola.error("Failed to read package.json or parse dependencies", { error })
    process.exit(1)
  }

  const srcDir = join(dir, "src", "ui")
  let files: string[] = []

  try {
    files = readdirSync(srcDir, { encoding: "utf-8" })
  } catch (error) {
    consola.error(`Failed to read directory: ${srcDir}`, { error })
    process.exit(1)
  }

  const totalFiles = files.length
  let processedFiles = 0
  let successfulFiles = 0
  let failedFiles = 0
  const errors: any[] = []
  const result = []

  consola.info(`Starting to process ${totalFiles} composition files...`)

  for (const file of files) {
    processedFiles++
    try {
      consola.info(`Processing file ${processedFiles}/${totalFiles}: ${file}`)
      const filePath = join(srcDir, file)
      const content = readFileSync(filePath, "utf-8")
      const { npmDependencies, fileDependencies } = getDependencies(
        getImports(content),
        dependencies,
      )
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
      successfulFiles++
    } catch (error) {
      failedFiles++
      errors.push({ file, error })
      consola.error(`Failed to process file: ${file}`, { error })
    }
  }

  consola.info(`Processing completed: ${successfulFiles}/${totalFiles} files succeeded, ${failedFiles}/${totalFiles} failed`)

  // Add index file
  try {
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
  } catch (error) {
    consola.error("Failed to create index file data", { error })
    errors.push({ file: "index.json", error })
  }

  // Ensure output directory exists
  const outputDir = join(publicDir, "compositions")
  ensureDirSync(outputDir)

  // Write files
  const writeErrors: any[] = []
  let writtenFiles = 0

  consola.info(`Writing composition files to ${outputDir}...`)
  for (const item of result) {
    try {
      const content = JSON.stringify(item.data, null, 2)
      await writeFile(item.path, content)
      writtenFiles++
    } catch (error) {
      writeErrors.push({ path: item.path, error })
      consola.error(`Failed to write file: ${item.path}`, { error })
    }
  }

  consola.info(`Writing completed: ${writtenFiles} files written, ${writeErrors.length} write errors`)

  // Generate error report
  if (errors.length > 0 || writeErrors.length > 0) {
    consola.error(`\n=== Error Report ===`)
    if (errors.length > 0) {
      consola.error(`\nProcessing Errors (${errors.length}):`)
      errors.forEach((err, idx) => {
        consola.error(`${idx + 1}. File: ${err.file}`)
        consola.error(`   Error: ${err.error.message}`)
      })
    }
    if (writeErrors.length > 0) {
      consola.error(`\nWrite Errors (${writeErrors.length}):`)
      writeErrors.forEach((err, idx) => {
        consola.error(`${idx + 1}. File: ${err.path}`)
        consola.error(`   Error: ${err.error.message}`)
      })
    }
    consola.error(`\nTotal Errors: ${errors.length + writeErrors.length}`)
  } else {
    consola.success("Composition files generated 🎉. Happy coding!")
  }

  // Exit with error code if there were any errors
  if (errors.length > 0 || writeErrors.length > 0) {
    process.exit(1)
  }
}

main().catch((err) => {
  consola.error(err)
  process.exit(1)
})
