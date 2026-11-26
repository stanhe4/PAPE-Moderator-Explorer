#!/usr/bin/env python3
"""Manual publication gate. Without --publish, performs read-only preflight only.

This script is intentionally not registered with any workflow, scheduler or hook.
"""
import argparse
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
import time
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
REPO = 'stanhe4/PAPE-Moderator-Explorer'
URL = 'https://stanhe4.github.io/PAPE-Moderator-Explorer/'
TAG = 'v1.0.0'

def run(args, capture=True, input=None):
    return subprocess.run(args,cwd=ROOT,text=True,input=input,check=True,
                          stdout=subprocess.PIPE if capture else None).stdout

def api(gh, endpoint, method='GET', payload=None):
    args=[gh,'api',endpoint,'--method',method]
    if payload is not None:
        args += ['--input','-']
    text=run(args,input=json.dumps(payload) if payload is not None else None)
    return json.loads(text) if text.strip() else None

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--publish',action='store_true',help='Request PUBLIC publication; still requires exact interactive confirmation')
    p.add_argument('--confirm-repository',default='')
    p.add_argument('--gh',default=shutil.which('gh') or 'gh')
    p.add_argument('--node',default=shutil.which('node') or 'node')
    p.add_argument('--output',type=Path,default=ROOT/'local-test/public')
    args=p.parse_args()
    run([sys.executable,'scripts/verify-data.py'],capture=False)
    assert run(['git','branch','--show-current']).strip()=='main','Use main'
    assert not run(['git','status','--porcelain']).strip(),'Commit reviewed files first'
    commit=run(['git','rev-parse','HEAD']).strip()
    assert run(['git','rev-list','-n','1',TAG]).strip()==commit,'HEAD must equal immutable v1.0.0'
    assert run(['git','remote','get-url','origin']).strip() in [f'https://github.com/{REPO}.git',f'https://github.com/{REPO}',f'git@github.com:{REPO}.git'],'Unexpected remote'
    info=api(args.gh,'repos/'+REPO)
    assert info['full_name']==REPO and info['permissions']['admin'],'Repository admin permission required'
    assert info['default_branch']=='main'
    remote_commit=api(args.gh,'repos/'+REPO+'/git/ref/heads/main')['object']['sha']
    assert remote_commit==commit,'Remote main differs; review before publication'
    # Both local and public browser checks must have their dependencies BEFORE exposure.
    run([args.node,'scripts/browser-test.cjs','--output',str(ROOT/'local-test/prepublish')],capture=False)
    print('Repository:',REPO,'\nCommit:',commit,'\nExpected URL (not yet verified):',URL)
    if not args.publish:
        print('READ-ONLY PREFLIGHT COMPLETE. No visibility or Pages changes were made.')
        return
    assert args.confirm_repository==REPO,'Pass the exact --confirm-repository value'
    assert sys.stdin.isatty(),'Publication requires a human at an interactive terminal'
    print('\nWARNING: This will expose ALL repository files AND ALL Git history to everyone.\nIt will enable a public Pages website. No automatic rollback can retract downloaded data.')
    phrase='PUBLISH '+REPO+' '+TAG
    if input('Type exactly '+phrase+' to authorize publication now:\n')!=phrase:
        raise SystemExit('Publication cancelled. No visibility or Pages changes were made.')
    # Recheck identity, branch and HEAD after the human authorization.
    assert run(['git','rev-parse','HEAD']).strip()==commit
    assert not run(['git','status','--porcelain']).strip()
    print('Public exposure starts now. Later validation failure DOES NOT restore confidentiality.')
    if info['private']:
        run([args.gh,'repo','edit',REPO,'--visibility','public','--accept-visibility-change-consequences'],capture=False)
    assert api(args.gh,'repos/'+REPO)['visibility']=='public'
    pages= subprocess.run([args.gh,'api','repos/'+REPO+'/pages'],cwd=ROOT,text=True,capture_output=True)
    if pages.returncode:
        if '404' not in pages.stderr and '404' not in pages.stdout:
            raise RuntimeError('Cannot inspect Pages: '+pages.stderr)
        api(args.gh,'repos/'+REPO+'/pages','POST',{'build_type':'legacy','source':{'branch':'main','path':'/'}})
    else:
        api(args.gh,'repos/'+REPO+'/pages','PUT',{'build_type':'legacy','source':{'branch':'main','path':'/'}})
    args.output.mkdir(parents=True,exist_ok=True)
    built=False
    for attempt in range(90):
        pages=api(args.gh,'repos/'+REPO+'/pages')
        if pages.get('status')=='errored':
            raise RuntimeError('Pages build failed. Inspect gh api repos/'+REPO+'/pages/builds/latest')
        if pages.get('status')=='built':
            built=True;break
        print('Waiting for Pages build:',pages.get('status'),flush=True)
        time.sleep(10)
    assert built,'Build timed out; inspect Pages build logs before continuing'
    assert pages['source']=={'branch':'main','path':'/'},pages
    assert pages['html_url'].rstrip('/')==URL.rstrip('/'),pages
    api(args.gh,'repos/'+REPO+'/pages','PUT',{'https_enforced':True})
    manifest=json.loads((ROOT/'validation/original-sha256.json').read_text())
    # No cookie, Authorization header, or GitHub account is used for these requests.
    verified=False
    for attempt in range(30):
        try:
            for name,digest in manifest['files'].items():
                public=URL+('' if name=='index.html' else name)
                with urllib.request.urlopen(public,timeout=30) as response:
                    assert response.status==200
                    assert response.geturl().startswith('https://')
                    if name=='index.html':assert response.headers.get_content_type()=='text/html'
                    assert hashlib.sha256(response.read()).hexdigest()==digest,name+' changed on deployment'
            verified=True;break
        except (OSError,AssertionError) as e:
            print('Waiting for HTTPS content:',e,flush=True);time.sleep(10)
    assert verified,'HTTPS/hash verification failed; content is already public'
    run([args.node,'scripts/browser-test.cjs','--url',URL,'--output',str(args.output)],capture=False)
    build=api(args.gh,'repos/'+REPO+'/pages/builds/latest')
    (args.output/'publication.json').write_text(json.dumps({'status':'PUBLIC_VERIFIED','url':URL,'repository':REPO,'commit':commit,'tag':TAG,'pages':api(args.gh,'repos/'+REPO+'/pages'),'build':build},indent=2)+'\n')
    print('PUBLIC VERIFIED:',URL)

if __name__=='__main__':
    main()
