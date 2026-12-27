import unittest, threading, json, urllib.request, urllib.error
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from pathlib import Path
import server
class Mock(BaseHTTPRequestHandler):
 def log_message(*args): pass
 def do_POST(self):
  self.server.received = (self.path,self.headers.get('Authorization'),json.loads(self.rfile.read(int(self.headers['Content-Length']))))
  if self.path.startswith('/reject'):
   self.send_response(302); self.send_header('Location','http://127.0.0.1:1/notallowed'); self.end_headers();return
  self.send_response(200);self.end_headers()
  self.wfile.write(json.dumps({'choices':[{'message':{'content':'一个替代解释'}}]}).encode())
class Tests(unittest.TestCase):
 def spin(self,handler):
  s=ThreadingHTTPServer(('127.0.0.1',0),handler); self.addCleanup(s.server_close)
  threading.Thread(target=s.serve_forever,daemon=True).start(); self.addCleanup(s.shutdown); return s
 def setUp(self):
  self.up=self.spin(Mock); self.app=self.spin(server.Handler)
  self.origin='http://127.0.0.1:'+str(self.app.server_port)
  self.app.settings=server.Settings('http://127.0.0.1:'+str(self.up.server_port)+'/v1','test-model','fake-key')
 def req(self,path,data=None,origin=None):
  req=urllib.request.Request(self.origin+path,data=json.dumps(data).encode() if data is not None else None,headers=({'Origin':origin or self.origin,'Content-Type':'application/json'} if data is not None else {}))
  try:
   with urllib.request.urlopen(req) as r:return r.status,r.read().decode()
  except urllib.error.HTTPError as e:return e.code,e.read().decode()
 def test_page_and_config_do_not_expose_key(self):
  self.assertIn('判断力笔记',self.req('/')[1])
  a,b=self.req('/api/status'); self.assertEqual(a,200);self.assertNotIn('fake-key',b)
  self.assertEqual(self.req('/server.py')[0],404)
 def test_ai_real_http_roundtrip(self):
  self.assertFalse(hasattr(self.up,'received'))
  a,b=self.req('/api/review',{'note':'事件：例子\n预测：答复'})
  self.assertEqual(a,200); self.assertIn('一个替代解释',b)
  path,key,payload=self.up.received
  self.assertEqual(path,'/v1/chat/completions'); self.assertEqual(key,'Bearer fake-key')
  self.assertEqual(payload['model'],'test-model');self.assertEqual(payload['messages'][1]['content'],'事件：例子\n预测：答复')
 def test_bad_origin_rejected_and_empty_note(self):
  self.assertEqual(self.req('/api/review',{'note':'秘密'},'https://elsewhere.example')[0],403)
  self.assertEqual(self.req('/api/review',{'note':' '})[0],400)
  self.assertFalse(hasattr(self.up,'received'))
 def test_redirect_never_followed(self):
  self.app.settings=server.Settings('http://127.0.0.1:'+str(self.up.server_port)+'/reject','test-model','fake-key')
  a,b=self.req('/api/review',{'note':'例子'});self.assertEqual(a,502);self.assertNotIn('fake-key',b)
 def test_no_network_when_unconfigured(self):
  self.app.settings=None
  self.assertEqual(self.req('/api/review',{'note':'例子'})[0],503)
  self.assertFalse(hasattr(self.up,'received'))
 def test_endpoint_limits(self):
  for v in ['http://example.com','https://user:pass@example.com','https://example.com/?x=1']:
   with self.assertRaises(ValueError):server.Settings(v,'model','key')
if __name__=='__main__':unittest.main()
