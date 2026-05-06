
type LogLevel = 'info' | 'warn' | 'error' | 'debug';

interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  context?: any;
  error?: {
    message: string;
    stack?: string;
    name: string;
  };
}

class Logger {
  private logs: LogEntry[] = [];
  private maxLogs = 100;

  private createEntry(level: LogLevel, message: string, context?: any, error?: any): LogEntry {
    return {
      timestamp: new Date().toISOString(),
      level,
      message,
      context,
      error: error ? {
        message: error.message || String(error),
        stack: error.stack,
        name: error.name || 'Error'
      } : undefined
    };
  }

  private addLog(entry: LogEntry) {
    this.logs.unshift(entry);
    if (this.logs.length > this.maxLogs) {
      this.logs.pop();
    }
    
    // Also log to console
    const consoleMethod = entry.level === 'debug' ? 'log' : entry.level;
    console[consoleMethod](`[${entry.level.toUpperCase()}] ${entry.message}`, {
      context: entry.context,
      error: entry.error,
      timestamp: entry.timestamp
    });
  }

  info(message: string, context?: any) {
    this.addLog(this.createEntry('info', message, context));
  }

  warn(message: string, context?: any) {
    this.addLog(this.createEntry('warn', message, context));
  }

  error(message: string, error?: any, context?: any) {
    this.addLog(this.createEntry('error', message, context, error));
  }

  debug(message: string, context?: any) {
    this.addLog(this.createEntry('debug', message, context));
  }

  getLogs(): LogEntry[] {
    return [...this.logs];
  }

  clearLogs() {
    this.logs = [];
  }

  exportLogs(): string {
    return JSON.stringify(this.logs, null, 2);
  }
}

export const logger = new Logger();
