#!/bin/bash
# ═══════════════════════════════════════════════════════════════
# Deploy Tribal Flow MCP Server to VPS
# Usage: ./deploy/deploy-mcp.sh
# ═══════════════════════════════════════════════════════════════

set -e

VPS_USER="joseph"
VPS_HOST="62.72.16.170"
VPS_PATH="/home/joseph/tribal-flow-mcp"
LOCAL_DIR="$(dirname "$0")/mcp-server"

echo ""
echo "  ╔═══════════════════════════════════════════╗"
echo "  ║  Deploiement Tribal Flow MCP Server       ║"
echo "  ╠═══════════════════════════════════════════╣"
echo "  ║  VPS : $VPS_USER@$VPS_HOST             ║"
echo "  ║  Path: $VPS_PATH           ║"
echo "  ╚═══════════════════════════════════════════╝"
echo ""

# 1. Verifier la connexion SSH
echo "[1/6] Verification SSH..."
ssh -o ConnectTimeout=5 "$VPS_USER@$VPS_HOST" "echo 'OK'" || { echo "ERREUR: SSH echoue"; exit 1; }

# 2. Creer le repertoire sur le VPS
echo "[2/6] Preparation du repertoire distant..."
ssh "$VPS_USER@$VPS_HOST" "mkdir -p $VPS_PATH/data $VPS_PATH/logs"

# 3. Synchroniser les fichiers
echo "[3/6] Synchronisation des fichiers..."
rsync -avz --progress \
  "$LOCAL_DIR/server.js" \
  "$LOCAL_DIR/package.json" \
  "$LOCAL_DIR/ecosystem.config.cjs" \
  "$LOCAL_DIR/nginx-flow-mcp.conf" \
  "$VPS_USER@$VPS_HOST:$VPS_PATH/"

# 4. Installer les dependances
echo "[4/6] Installation des dependances..."
ssh "$VPS_USER@$VPS_HOST" "cd $VPS_PATH && npm install --production"

# 5. Demarrer/redemarrer avec PM2
echo "[5/6] Demarrage PM2..."
ssh "$VPS_USER@$VPS_HOST" "cd $VPS_PATH && (pm2 delete tribal-flow-mcp 2>/dev/null || true) && pm2 start ecosystem.config.cjs && pm2 save"

# 6. Verifier la sante
echo "[6/6] Verification de sante..."
sleep 2
ssh "$VPS_USER@$VPS_HOST" "curl -s http://localhost:3848/health" | python3 -m json.tool 2>/dev/null || echo "Health check en attente..."

echo ""
echo "  ✓ Deploy termine !"
echo ""
echo "  Endpoint local  : http://$VPS_HOST:3848/"
echo "  Endpoint HTTPS  : https://tribalprint.ci/flow-mcp/"
echo ""
echo "  IMPORTANT: Ajouter le bloc Nginx si pas encore fait :"
echo "  sudo cp /var/www/tribal-flow-mcp/nginx-flow-mcp.conf /etc/nginx/snippets/"
echo "  Puis ajouter 'include /etc/nginx/snippets/nginx-flow-mcp.conf;' dans le server block HTTPS de tribalprint.ci"
echo "  Et: sudo nginx -t && sudo systemctl reload nginx"
echo ""
