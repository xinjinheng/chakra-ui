import { consola } from "consola";
import { setTimeout } from "node:timers/promises";

interface RetryConfig {
  maxRetries: number;
  retryInterval: number; // milliseconds
}

interface ErrorInfo {
  component?: string;
  file?: string;
  import?: string;
  operation?: string;
  error: Error;
  errorType: string;
  timestamp: string;
}

interface ProgressInfo {
  total: number;
  processed: number;
  successful: number;
  failed: number;
}

export class ErrorHandler {
  private errors: ErrorInfo[] = [];
  private progress: ProgressInfo = { total: 0, processed: 0, successful: 0, failed: 0 };
  private retryConfig: RetryConfig;

  constructor(config?: Partial<RetryConfig>) {
    // 从环境变量获取配置，如果没有则使用默认值或传入的配置
    const envMaxRetries = process.env.ERROR_HANDLER_MAX_RETRIES ? parseInt(process.env.ERROR_HANDLER_MAX_RETRIES) : undefined;
    const envRetryInterval = process.env.ERROR_HANDLER_RETRY_INTERVAL ? parseInt(process.env.ERROR_HANDLER_RETRY_INTERVAL) : undefined;
    
    this.retryConfig = {
      maxRetries: config?.maxRetries ?? envMaxRetries ?? 3,
      retryInterval: config?.retryInterval ?? envRetryInterval ?? 1000,
    };
  }

  /**
   * 执行带异常捕获和重试的异步操作
   */
  async executeWithRetry<T>(
    operation: () => Promise<T>,
    options?: { component?: string; file?: string; import?: string; operation?: string; timeout?: number }
  ): Promise<T | null> {
    const { component, file, import: importPath, operation: operationName, timeout = 10000 } = options ?? {};
    
    for (let attempt = 1; attempt <= this.retryConfig.maxRetries; attempt++) {
      try {
        const result = await Promise.race([
          operation(),
          setTimeout(timeout).then(() => {
            throw new Error(`Operation timed out after ${timeout}ms`);
          })
        ]);
        
        this.updateProgress(true);
        return result;
      } catch (error) {
        const errorInstance = error as Error;
        const errorType = this.getErrorType(errorInstance);
        
        if (attempt < this.retryConfig.maxRetries && this.isRetriable(errorType)) {
          consola.warn(
            `[${this.formatTime(new Date())}] Attempt ${attempt} failed for ${component ?? file ?? importPath ?? operationName ?? "operation"}: ${errorInstance.message}. ` +
            `Retrying in ${this.retryConfig.retryInterval}ms...`
          );
          await setTimeout(this.retryConfig.retryInterval);
        } else {
          consola.error(
            `[${this.formatTime(new Date())}] Failed to process ${component ?? file ?? importPath ?? operationName ?? "operation"} after ${attempt} attempts: ${errorInstance.message}`
          );
          
          this.errors.push({ 
            component, 
            file, 
            import: importPath, 
            operation: operationName, 
            error: errorInstance, 
            errorType, 
            timestamp: this.formatDate(new Date()) 
          });
          this.updateProgress(false);
          return null;
        }
      }
    }
    
    return null;
  }

  /**
   * 执行带异常捕获的同步操作
   */
  executeWithCatch<T>(
    operation: () => T,
    options?: { component?: string; file?: string; import?: string; operation?: string }
  ): T | null {
    const { component, file, import: importPath, operation: operationName } = options ?? {};
    
    try {
      const result = operation();
      this.updateProgress(true);
      return result;
    } catch (error) {
      const errorInstance = error as Error;
      const errorType = this.getErrorType(errorInstance);
      
      consola.error(
        `[${this.formatTime(new Date())}] Failed to process ${component ?? file ?? importPath ?? operationName ?? "operation"}: ${errorInstance.message}`
      );
      
      this.errors.push({ 
        component, 
        file, 
        import: importPath, 
        operation: operationName, 
        error: errorInstance, 
        errorType, 
        timestamp: this.formatDate(new Date()) 
      });
      this.updateProgress(false);
      return null;
    }
  }

  /**
   * 设置总操作数（用于进度跟踪）
   */
  setTotal(total: number): void {
    this.progress.total = total;
  }

  /**
   * 输出进度信息
   */
  showProgress(): void {
    const { total, processed, successful, failed } = this.progress;
    if (total === 0) return;
    
    const percentage = Math.round((processed / total) * 100);
    const remaining = total - processed;
    const successRate = total > 0 ? Math.round((successful / total) * 100) : 0;
    const estimatedTimeRemaining = remaining * (this.retryConfig.retryInterval / 1000); // 简单估算剩余时间
    
    consola.info(
      `[${this.formatTime(new Date())}] Progress: ${percentage}% (${processed}/${total}) | ` +
      `Successful: ${successful} (${successRate}%) | ` +
      `Failed: ${failed} | Remaining: ${remaining} | ` +
      `Estimated Time Remaining: ${Math.round(estimatedTimeRemaining)}s`
    );
  }

  /**
   * 输出错误汇总报告
   */
  showErrorReport(): void {
    if (this.errors.length === 0) {
      consola.success(`[${this.formatTime(new Date())}] All operations completed successfully!`);
      return;
    }
    
    consola.error(`\n[${this.formatTime(new Date())}] Error Summary (${this.errors.length} errors):`);
    
    // 按错误类型分组
    const errorsByType = this.errors.reduce((acc, error) => {
      if (!acc[error.errorType]) {
        acc[error.errorType] = [];
      }
      acc[error.errorType].push(error);
      return acc;
    }, {} as Record<string, ErrorInfo[]>);
    
    for (const [errorType, errors] of Object.entries(errorsByType)) {
      consola.error(`\n${errorType} (${errors.length} errors):`);
      errors.forEach((error) => {
        const componentInfo = error.component ? `Component: ${error.component} | ` : "";
        const fileInfo = error.file ? `File: ${error.file} | ` : "";
        const importInfo = error.import ? `Import: ${error.import} | ` : "";
        const operationInfo = error.operation ? `Operation: ${error.operation} | ` : "";
        const timestampInfo = error.timestamp ? `Timestamp: ${error.timestamp} | ` : "";
        consola.error(`  ${timestampInfo}${componentInfo}${fileInfo}${importInfo}${operationInfo}Error: ${error.error.message}`);
      });
    }
    
    // 输出错误统计
    consola.error(`\nError Statistics:`);
    consola.error(`  Total Errors: ${this.errors.length}`);
    consola.error(`  Error Types: ${Object.keys(errorsByType).length}`);
    consola.error(`  Most Common Error: ${Object.entries(errorsByType).sort((a, b) => b[1].length - a[1].length)[0][0]} (${Object.entries(errorsByType).sort((a, b) => b[1].length - a[1].length)[0][1].length} errors)`);
  }

  private formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    const seconds = String(date.getSeconds()).padStart(2, "0");
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  }
  
  private formatTime(date: Date): string {
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    const seconds = String(date.getSeconds()).padStart(2, "0");
    return `${hours}:${minutes}:${seconds}`;
  }

  /**
   * 获取错误类型
   */
  private getErrorType(error: Error): string {
    const errorMessage = error.message.toLowerCase();
    
    if (errorMessage.includes("timed out") || errorMessage.includes("timeout")) {
      return "TimeoutError";
    }
    if (errorMessage.includes("json") && (errorMessage.includes("parse") || errorMessage.includes("syntax"))) {
      return "JSONParseError";
    }
    if (errorMessage.includes("file") && errorMessage.includes("not found")) {
      return "FileNotFoundError";
    }
    if (errorMessage.includes("permission") || errorMessage.includes("access denied")) {
      return "PermissionError";
    }
    if (errorMessage.includes("read")) {
      return "ReadError";
    }
    if (errorMessage.includes("write")) {
      return "WriteError";
    }
    if (errorMessage.includes("directory") && errorMessage.includes("not found")) {
      return "DirectoryNotFoundError";
    }
    
    return error.name || "UnknownError";
  }

  /**
   * 检查错误是否可重试
   */
  private isRetriable(errorType: string): boolean {
    const retriableErrors = [
      "TimeoutError", 
      "ReadError", 
      "WriteError",
      "FileNotFoundError",
      "DirectoryNotFoundError"
    ];
    return retriableErrors.includes(errorType);
  }

  /**
   * 更新进度信息
   */
  private updateProgress(success: boolean): void {
    this.progress.processed++;
    if (success) {
      this.progress.successful++;
    } else {
      this.progress.failed++;
    }
  }
}

// 导出一个全局实例，方便使用
export const errorHandler = new ErrorHandler();

// 导出配置类型，方便其他模块使用
export type { RetryConfig, ErrorInfo, ProgressInfo };
