"""Collect public employer ATS boards. No credentials, no application actions."""
import argparse
import datetime as dt
import html
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import time
from urllib.error import HTTPError
from urllib.parse import quote, urlencode, urlparse
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
class Plain(HTMLParser):
    def __init__(self):
        super().__init__(); self.parts = []; self.skip = 0
    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style"): self.skip += 1
        if tag in ("p", "li", "br", "div", "h2", "h3"): self.parts.append("\n")
    def handle_endtag(self, tag):
        if tag in ("script", "style"): self.skip = max(0, self.skip-1)
    def handle_data(self, data):
        if not self.skip: self.parts.append(data)
def clean(s):
    p = Plain(); p.feed(html.unescape(str(s or ""))); return re.sub(r"\n\s*\n", "\n", "".join(p.parts)).strip()
def get(url):
    for attempt in range(3):
        try:
            with urlopen(Request(url, headers={"User-Agent":"AnhuiJobCopilot/2.0 public job index", "Accept":"application/json"}), timeout=25) as r:
                return json.load(r)
        except HTTPError as e:
            if e.code not in (429, 500, 502, 503, 504) or attempt == 2: raise
            time.sleep(2 ** (attempt + 1))
    raise RuntimeError("retry exhausted")
def pull(b):
    slug = quote(b["board"], safe="")
    provider = b["provider"]
    if provider == "greenhouse":
        return get(f"https://boards-api.greenhouse.io/v1/boards/{slug}/jobs?content=true")["jobs"]
    if provider == "ashby":
        return [j for j in get(f"https://api.ashbyhq.com/posting-api/job-board/{slug}")["jobs"] if j.get("isListed", True)]
    if provider == "lever":
        out = []
        for skip in range(0, 100000, 100):
            page = get(f"https://api.lever.co/v0/postings/{slug}?" + urlencode({"mode":"json","limit":100,"skip":skip}))
            if not isinstance(page, list): raise ValueError("unexpected Lever response")
            out.extend(page)
            if len(page) < 100: return out
        raise ValueError("pagination limit reached")
    raise ValueError("unsupported provider")
def normalize(b, j, now):
    p = b["provider"]
    if p == "greenhouse":
        title, url, location, jd = j.get("title"), j.get("absolute_url"), (j.get("location") or {}).get("name"), clean(j.get("content"))
        jid, date = j.get("id"), j.get("updated_at")
    elif p == "lever":
        title, url, location = j.get("text"), j.get("hostedUrl"), (j.get("categories") or {}).get("location")
        jd = "\n".join([clean(j.get("descriptionPlain") or j.get("description")), *[clean(x.get("text"))+"\n"+clean(x.get("content")) for x in j.get("lists", [])], clean(j.get("additionalPlain") or j.get("additional"))])
        jid = j.get("id"); date = None
    else:
        title, url, location = j.get("title"), j.get("jobUrl"), j.get("location")
        jd = clean(j.get("descriptionPlain") or j.get("descriptionHtml")); jid = j.get("id") or url; date = j.get("publishedAt")
    if not (title and jid and url and urlparse(url).scheme == "https"): return None
    return {"id":f"{p}:{b['board']}:{jid}", "title":title, "company":b["company"],"location":location or "地点待核验","source":url,"sourceName":p,"board":b["board"],"provider":p,"posted":date or "发布日期未提供","fetchedAt":now,"jd":jd,"state":"listed"}
FOCUS = re.compile(r"\b(?:legal|law|compliance|regulatory|privacy|data protection|data governance|ai governance|ai policy|technology policy|government affairs|public affairs|policy|research assistant|international affairs|risk advisory|due diligence|claims|trade compliance|intellectual property|contracts?)\b|法务|法律|涉外|合规|知识产权|政策|公共事务|政府事务|研究助理|风险咨询|尽职调查|合同", re.I)
JUNIOR = re.compile(r"\b(?:intern(?:ship)?|trainee|graduate|entry.level|junior|research assistant|student|apprentice)\b|实习|校招|应届|培训生|研究助理|助理", re.I)
SENIOR = re.compile(r"\b(?:senior|director|head of|manager|principal|lead counsel|vice president|vp)\b|高级|资深|总监|经理|负责人", re.I)
def relevant(j):
    title = j.get("title","")
    return bool(FOCUS.search(title) and JUNIOR.search(title) and not SENIOR.search(title))

def collect(boards, old):
    now = dt.datetime.now(dt.timezone.utc).isoformat()
    result, statuses = [], []
    for b in boards:
        key = (b["provider"],b["board"])
        try:
            all_records = [r for i in pull(b) if (r := normalize(b,i,now))]
            records = [r for r in all_records if relevant(r)][:12]
            result.extend(records); statuses.append({"company":b["company"],"provider":key[0],"board":key[1],"status":"ok","count":len(records),"checkedAt":now})
        except Exception as e:
            retained = [dict(j,state="stale") for j in old if (j.get("provider"),j.get("board")) == key]
            result.extend(retained); statuses.append({"company":b["company"],"provider":key[0],"board":key[1],"status":"error","count":len(retained),"checkedAt":now,"message":str(e)[:250]})
        time.sleep(.25)
    unique = {}
    for j in result:
        k = j["source"].split("?")[0].rstrip("/")
        if k not in unique or j["state"]=="listed": unique[k]=j
    return {"generatedAt":now,"jobs":sorted(unique.values(),key=lambda j:j["state"]!="listed")[:60],"sources":statuses}
def main():
    a=argparse.ArgumentParser(); a.add_argument("--boards",type=Path,default=ROOT/"data/boards.json"); a.add_argument("--output",type=Path,default=ROOT/"data/jobs.json"); args=a.parse_args()
    old=json.loads(args.output.read_text())["jobs"] if args.output.exists() else []
    data=collect(json.loads(args.boards.read_text()),old)
    args.output.parent.mkdir(parents=True,exist_ok=True)
    temp=args.output.with_suffix(".tmp"); temp.write_text(json.dumps(data,ensure_ascii=False,separators=(",",":"))); temp.replace(args.output)
    print(json.dumps({"listed":sum(j["state"]=="listed" for j in data["jobs"]),"retained_stale":sum(j["state"]=="stale" for j in data["jobs"]),"sources":data["sources"]},ensure_ascii=False))
if __name__=="__main__": main()
