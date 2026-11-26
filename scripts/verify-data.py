#!/usr/bin/env python3
"""Check bytes and original display strings, never recalculate study estimates."""
import argparse
import collections
import csv
import hashlib
import io
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
FILES = ['index.html', 'subgroup.csv', 'omnibus.csv', 'pairwise.csv']

def verify():
    manifest = json.loads((ROOT / 'validation/original-sha256.json').read_text())
    hashes = {n: hashlib.sha256((ROOT / n).read_bytes()).hexdigest() for n in FILES}
    assert hashes == manifest['files'], 'Original scientific file bytes changed'
    html = (ROOT / 'index.html').read_text()
    dataset = json.loads(re.search(r'<script id="dataset"[^>]*>(.*?)</script>', html, re.S)[1])
    expected = {'Subgroup': [45,45,45,45], 'Omnibus': [16,16,16,16], 'Pairwise': [46,46,44,44]}
    frames = ['Baseline / Slope', 'Baseline / Final-set', 'CON / Slope', 'CON / Final-set']
    result = {'sha256': hashes, 'analyses': {}, 'resources': re.findall(r'(?:src|href)=[\"\'](.*?)[\"\']', html)}
    assert result['resources'] == [], 'Unexpected external/static resource dependency'
    total = 0
    for kind, counts in expected.items():
        groups = dataset[kind]
        assert [g['frame'] for g in groups] == frames
        assert [len(g['rows']) for g in groups] == counts
        actual = list(csv.reader(io.StringIO((ROOT / (kind.lower()+'.csv')).read_text(encoding='utf-8-sig'))))
        rows = [[g['frame'], g['source'], *r] for g in groups for r in g['rows']]
        assert actual[0] == ['Framework','Source',*groups[0]['headers']]
        assert actual[1:] == rows, f'{kind}: CSV and HTML differ in strings or order'
        assert len(rows) == len(set(tuple(r) for r in rows)), 'Duplicate complete rows'
        keys = [(r[0],r[2],r[3]) for r in rows]
        assert len(keys) == len(set(keys)), 'Duplicate framework/moderator/category keys'
        assert all(isinstance(v,str) for row in rows for v in row)
        def significant(v):
            return v != 'NA' and float(v.lstrip('<')) < .05
        pidx = {'Subgroup':7,'Omnibus':6,'Pairwise':8}[kind]
        significant_count = sum(significant(r[pidx]) for g in groups for r in g['rows'])
        result['analyses'][kind] = {'records':len(rows),'per_frame':counts,'NA_cells':sum(v=='NA' for r in rows for v in r),'significant_displayed_p':significant_count,'exact_string_and_order_match':True,'duplicate_rows':0,'duplicate_keys':0}
        total += len(rows)
    assert total == 424
    cards = re.findall(r'<div class="stat"><strong>(.*?)</strong>',html)
    assert cards == ['180','64','180',str(result['analyses']['Pairwise']['significant_displayed_p'])]
    result.update(total_records=total, original_bytes_unchanged=True, summary_cards_match=True, status='PASS')
    return result

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--output', type=Path)
    args = parser.parse_args()
    result = verify()
    rendered = json.dumps(result,ensure_ascii=False,indent=2)+'\n'
    if args.output:
        args.output.parent.mkdir(parents=True,exist_ok=True)
        args.output.write_text(rendered)
    print(rendered)
