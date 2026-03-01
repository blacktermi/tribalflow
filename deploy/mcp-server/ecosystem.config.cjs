module.exports = {
  apps: [{
    name: 'tribal-flow-mcp',
    script: './server.js',
    cwd: '/home/joseph/tribal-flow-mcp',
    instances: 1,
    exec_mode: 'fork',
    max_memory_restart: '200M',
    env: {
      NODE_ENV: 'production',
      PORT: 3848
    },
    error_file: './logs/error.log',
    out_file: './logs/out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss'
  }]
};
