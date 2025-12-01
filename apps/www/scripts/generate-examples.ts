import { uniq } from "@/utils/shared"
import { ensureDirSync } from "fs-extra"
import { writeFile } from "node:fs/promises"
import { join } from "node:path"
import { ProjectSdk } from "../utils/project-sdk"
import { consola } from "consola"

async function main() {
  const project = new ProjectSdk()
  const components = project.components
  const totalComponents = components.length
  let processedComponents = 0
  let successfulComponents = 0
  let failedComponents = 0
  const errors: any[] = []

  consola.info(`Starting to generate examples for ${totalComponents} components...`)

  const results = []
  for (const component of components) {
    processedComponents++
    try {
      consola.info(`Processing component ${processedComponents}/${totalComponents}: ${component}`)
      const examples = await project.parseExamples(component)
      const snippet = project.getSnippetCode(component)
      const file = snippet ? project.getSnippetImportPath(component) : undefined
      results.push({ name: component, file, snippet, examples })
      successfulComponents++
    } catch (error) {
      failedComponents++
      errors.push({ component, error })
      consola.error(`Failed to process component: ${component}`, { error })
    }
  }

  consola.info(`Processing completed: ${successfulComponents}/${totalComponents} components succeeded, ${failedComponents}/${totalComponents} failed`)

  // Write example files
  const outputDir = join(project.publicPath, "r", "examples")
  ensureDirSync(outputDir)
  const writeErrors: any[] = []
  let writtenFiles = 0

  consola.info(`Writing example files to ${outputDir}...`)
  for (const result of results) {
    if (result.examples.length === 0) continue
    try {
      const filePath = join(outputDir, `${result.name}.json`)
      await writeFile(filePath, JSON.stringify(result, null, 2))
      writtenFiles++
    } catch (error) {
      writeErrors.push({ component: result.name, error })
      consola.error(`Failed to write example file for component: ${result.name}`, { error })
    }
  }

  // Write index file
  try {
    const indexContent = results.flatMap((json) =>
      json.examples.map((ex) => ex.name),
    )
    const indexPath = join(outputDir, "index.json")
    await writeFile(indexPath, JSON.stringify(uniq(indexContent), null, 2))
    writtenFiles++
  } catch (error) {
    writeErrors.push({ component: "index", error })
    consola.error(`Failed to write index file`, { error })
  }

  consola.info(`Writing completed: ${writtenFiles} files written, ${writeErrors.length} write errors`)

  // Generate error report
  if (errors.length > 0 || writeErrors.length > 0) {
    consola.error(`\n=== Error Report ===`)
    if (errors.length > 0) {
      consola.error(`\nProcessing Errors (${errors.length}):`)
      errors.forEach((err, idx) => {
        consola.error(`${idx + 1}. Component: ${err.component}`)
        consola.error(`   Error: ${err.error.message}`)
      })
    }
    if (writeErrors.length > 0) {
      consola.error(`\nWrite Errors (${writeErrors.length}):`)
      writeErrors.forEach((err, idx) => {
        consola.error(`${idx + 1}. Component: ${err.component}`)
        consola.error(`   Error: ${err.error.message}`)
      })
    }
    consola.error(`\nTotal Errors: ${errors.length + writeErrors.length}`)
  } else {
    consola.success(`All examples generated successfully!`)
  }

  // Exit with error code if there were any errors
  if (errors.length > 0 || writeErrors.length > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  consola.error(`Unexpected error in main function`, { err });
  process.exit(1);
});
