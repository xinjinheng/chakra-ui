import { uniq } from "@/utils/shared"
import { ensureDirSync } from "fs-extra"
import { writeFile } from "node:fs/promises"
import { join } from "node:path"
import { ProjectSdk } from "../utils/project-sdk"
import { errorHandler } from "../utils/error-handler"

async function main() {
  const project = new ProjectSdk()
  
  // 设置总操作数
  errorHandler.setTotal(project.components.length)

  const results = []
  
  for (const component of project.components) {
    const examples = await errorHandler.executeWithRetry(
      () => project.parseExamples(component),
      { component, timeout: 10000 }
    )
    
    const snippet = errorHandler.executeWithCatch(
      () => project.getSnippetCode(component),
      { component }
    )
    
    const file = snippet ? project.getSnippetImportPath(component) : undefined
    
    if (examples && examples.length > 0) {
      results.push({ name: component, file, snippet, examples })
    }
    
    // 显示进度
    errorHandler.showProgress()
  }

  const writePromises = results.map((json) => {
    ensureDirSync(join(project.publicPath, "r", "examples"))
    
    return errorHandler.executeWithRetry(
      () => writeFile(
        join(project.publicPath, "r", "examples", `${json.name}.json`),
        JSON.stringify(json, null, 2),
      ),
      { component: json.name, file: `${json.name}.json`, timeout: 10000 }
    )
  })

  const indexContent = results.flatMap((json) =>
    json.examples.map((ex) => ex.name),
  )

  await Promise.all([
    ...writePromises,
    errorHandler.executeWithRetry(
      () => writeFile(
        join(project.publicPath, "r", "examples", "index.json"),
        JSON.stringify(uniq(indexContent), null, 2),
      ),
      { file: "index.json", timeout: 10000 }
    )
  ])
  
  // 显示错误汇总报告
  errorHandler.showErrorReport()
}

main().catch((err) => {
  errorHandler.executeWithCatch(() => { throw err; });
  process.exit(1);
});
