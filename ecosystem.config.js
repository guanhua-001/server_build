const path = require('path');

module.exports = {
  apps: [
    {
      name: 'info-server',
      script: './dist/src/main.js',
      cwd: path.resolve(__dirname), 
      instances: 1, // 或者使用 'max' 启用集群模式
      exec_mode: 'fork', // 'fork' 或 'cluster'
      watch: false, // 生产环境建议设为 false
      max_memory_restart: '1G', // 内存超过 1G 时自动重启
      env: {
        NODE_ENV: 'development',
        PORT: 3002,
      },
      env_production: {
        NODE_ENV: 'production',
        PORT: 3002,
      },
      time: true, // 日志添加时间戳
      merge_logs: true, // 合并日志
      autorestart: true, // 自动重启
      max_restarts: 10, // 最大重启次数
      min_uptime: '10s', // 最小运行时间
      restart_delay: 4000, // 重启延迟（毫秒）
      // 忽略监听的文件/目录
      ignore_watch: [
        'node_modules',
        'logs',
        'dist',
        '.git',
        '*.log',
      ],
      // 监听文件变化（仅在 watch: true 时生效）
      watch_options: {
        followSymlinks: false,
      },
      // 进程退出时的清理
      kill_timeout: 5000,
      // 等待进程关闭的时间
      wait_ready: true,
      listen_timeout: 10000,
    },
  ]
};

