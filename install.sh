#!/bin/bash
set -e
apt-get update -qq && apt-get install -y -qq curl unzip python3 >/dev/null 2>&1 || true
curl -L -o /tmp/xray.zip https://github.com/XTLS/Xray-core/releases/download/v25.11.11/Xray-linux-64.zip
unzip -o /tmp/xray.zip -d /usr/local/bin/ xray
chmod +x /usr/local/bin/xray
/usr/local/bin/xray version
python3 - <<'PY'
import subprocess, uuid, json, os
os.makedirs('/usr/local/etc/xray', exist_ok=True)
u=str(uuid.uuid4())
out=subprocess.check_output(['/usr/local/bin/xray','x25519'], text=True)
priv=[l.split(': ')[1].strip() for l in out.splitlines() if 'Private' in l][0]
pub=[l.split(': ')[1].strip() for l in out.splitlines() if 'Public' in l][0]
def inbound(port):
    return {"port":port,"protocol":"vless","settings":{"clients":[{"id":u,"flow":"xtls-rprx-vision"}],"decryption":"none"},"streamSettings":{"network":"tcp","security":"reality","realitySettings":{"show":False,"dest":"www.microsoft.com:443","xver":0,"serverNames":["www.microsoft.com"],"privateKey":priv,"shortIds":[""]}}}
cfg={"log":{"loglevel":"warning"},"inbounds":[inbound(p) for p in (443,26668,8080)],"outbounds":[{"protocol":"freedom"}]}
open('/usr/local/etc/xray/config.json','w').write(json.dumps(cfg))
open('/root/start-xray.sh','w').write('#!/bin/sh\nnohup /usr/local/bin/xray run -c /usr/local/etc/xray/config.json >/tmp/xray.log 2>&1 &\n')
os.chmod('/root/start-xray.sh',0o755)
subprocess.run(['pkill','xray'], capture_output=True)
subprocess.Popen(['/usr/local/bin/xray','run','-c','/usr/local/etc/xray/config.json'], stdout=open('/tmp/xray.log','w'), stderr=subprocess.STDOUT, start_new_session=True)
print('LINK=vless://'+u+'@sg-sgp06.altare.global:26668?encryption=none&flow=xtls-rprx-vision&security=reality&sni=www.microsoft.com&fp=chrome&pbk='+pub+'&type=tcp#Altare-SG')
PY
