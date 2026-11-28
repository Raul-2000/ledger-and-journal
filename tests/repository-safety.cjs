'use strict';
const fs=require('node:fs'),cp=require('node:child_process'),assert=require('node:assert/strict');
const files=cp.execFileSync('git',['ls-files','-z'],{encoding:'utf8'}).split('\0').filter(Boolean);
const banned=/^(?:.*\/)?(?:\.env(?:\..*)?|credentials|secrets|service-account[^/]*|\.npmrc|\.netrc)(?:\/|$)|\.(?:pem|key|p12|pfx|jks|keystore|kdbx|db|sqlite3?|dump|bak|backup|csv|xlsx?|pdf|docx|zip|log)$/i;
const patterns=[/AIza[0-9A-Za-z_-]{35}/, /sb_secret_[A-Za-z0-9_-]{16,}/, /gh[pousr]_[A-Za-z0-9]{30,}/, /github_pat_[A-Za-z0-9_]{40,}/, /-----BEGIN (?:RSA |EC |OPENSSH |ENCRYPTED )?PRIVATE KEY-----/, /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/, /eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/];
for(const f of files){
 assert(!banned.test(f),'Potential private file tracked: '+f);
 if(f.endsWith('.sql'))assert(/^supabase\/(?:migrations\/\d{14}_[a-z_]+\.sql|tests\/[a-z-]+\.sql)$/.test(f),'Unreviewed SQL file path: '+f);
 if(!/\.(?:html|js|cjs|ts|md|sql|ya?ml|sh|txt)$/.test(f))continue;
 const data=fs.readFileSync(f,'utf8');
 for(const p of patterns)assert(!p.test(data),'Potential credential pattern in '+f+'; inspect locally and rotate if real.');
}
const migrations=files.filter(f=>/^supabase\/migrations\/\d{14}_[a-z_]+\.sql$/.test(f)).sort();
assert(migrations.length>=19,'Missing recovered database migrations');
assert(new Set(migrations.map(f=>f.match(/\d{14}/)[0])).size===migrations.length,'Duplicate migration version');
for(const f of migrations)assert(fs.readFileSync(f,'utf8').trim().length>20,'Empty migration: '+f);
console.log('Tracked-file secret patterns and schema migration inventory passed. This is not a comprehensive secret scanner.');
