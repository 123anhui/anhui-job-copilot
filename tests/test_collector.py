import unittest
from unittest.mock import patch
from scripts.collect_jobs import normalize,collect
class Collector(unittest.TestCase):
    def setUp(self): self.b={'provider':'greenhouse','board':'example','company':'Example'}
    def test_normalize(self):
        j=normalize(self.b,{'id':12,'title':'Legal Intern','absolute_url':'https://example.org/job','location':{'name':'Remote'},'content':'<p>Legal research</p><script>malicious</script>'},'2026-12-08')
        self.assertEqual(j['jd'],'Legal research');self.assertEqual(j['state'],'listed')
    @patch('scripts.collect_jobs.time.sleep')
    @patch('scripts.collect_jobs.pull')
    def test_fail_closed(self,pull,sleep):
        pull.side_effect=OSError('network')
        old={'provider':'greenhouse','board':'example','source':'https://example.org/job','state':'listed'}
        d=collect([self.b],[old]);self.assertEqual(d['jobs'][0]['state'],'stale');self.assertEqual(d['sources'][0]['status'],'error')
    @patch('scripts.collect_jobs.time.sleep')
    @patch('scripts.collect_jobs.pull')
    def test_removed_and_duplicate(self,pull,sleep):
        j={'id':1,'title':'Legal Intern','absolute_url':'https://example.org/job','content':'<p>Contract review</p>'}
        pull.return_value=[j,j]
        d=collect([self.b],[{'provider':'greenhouse','board':'example','source':'https://example.org/old'}]);self.assertEqual(len(d['jobs']),1)
if __name__=='__main__':unittest.main()
