from http.server import BaseHTTPRequestHandler, HTTPServer
import json
STATE={'hasSession':True,'source':'panel','title':'这是一个非常非常长的歌名用来测试悬停滚动是否正常工作','artist':'这是一个同样很长的歌手名字用于测试第二行滚动是否正常工作','playing':False,'position':1,'duration':219,'volume':0.4,'muted':False,'coverUrl':'','chorusStart':87,'lyricText':'短歌词测试','lyricTranslation':'Short translation','hasLyrics':True,'lyricOffset':500}
class H(BaseHTTPRequestHandler):
    def log_message(self,*a): pass
    def do_GET(self):
        body=json.dumps({'state':STATE},ensure_ascii=False).encode()
        self.send_response(200); self.send_header('Content-Type','application/json; charset=utf-8'); self.send_header('Content-Length',str(len(body))); self.end_headers(); self.wfile.write(body)
    def do_POST(self):
        n=int(self.headers.get('Content-Length','0')); raw=self.rfile.read(n).decode('utf-8','replace')
        try:
            b=json.loads(raw)
            if b.get('action')=='toggle': STATE['playing']=not STATE['playing']
            if b.get('action')=='mute': STATE['muted']=not STATE['muted']
            if b.get('action')=='seek': STATE['position']=float(b.get('value',0))
            if b.get('action')=='volume': STATE['volume']=float(b.get('value',0))
            if b.get('action')=='lyric-offset': STATE['lyricOffset']=int(b.get('value',500))
        except Exception: pass
        self.send_response(202); self.send_header('Content-Type','application/json'); self.end_headers(); self.wfile.write(b'{"ok":true}')
HTTPServer(('127.0.0.1',8099),H).serve_forever()
