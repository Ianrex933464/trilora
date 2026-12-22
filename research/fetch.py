import subprocess, re, os, json
snaps = {
 '2007': ('20071001153102','http://www.trilulilu.ro/'),
 '2008': ('20081001112432','http://www.trilulilu.ro/'),
 '2009': ('20091001011723','http://www.trilulilu.ro/'),
 '2010': ('20101231051954','http://www.trilulilu.ro/'),
 '2011': ('20111231204448','http://www.trilulilu.ro/'),
 '2012': ('20121231064651','http://www.trilulilu.ro/'),
 '2013': ('20130701035333','http://www.trilulilu.ro/'),
 '2014': ('20141202025138','http://www.trilulilu.ro/'),
 '2015': ('20151201002826','http://www.trilulilu.ro/'),
}
for year,(ts,url) in snaps.items():
    out=f'research/raw/{year}.html'
    cmd=['curl','-sSL','--compressed','--max-time','45','-A','Mozilla/5.0',f'https://web.archive.org/web/{ts}id_/{url}','-o',out]
    r=subprocess.run(cmd, capture_output=True, text=True)
    size=os.path.getsize(out) if os.path.exists(out) else 0
    html=open(out,encoding='utf-8',errors='replace').read() if size else ''
    title=re.search(r'<title[^>]*>(.*?)</title>',html,re.I|re.S)
    css=re.findall(r'<link[^>]+href=["\']([^"\']+)["\']',html,re.I)
    css=[c for c in css if 'css' in c.lower() or 'style' in c.lower()]
    print(year, ts, 'size',size, 'exit',r.returncode, 'title', (title.group(1).strip()[:100] if title else None))
    print('  css:', css[:12])
