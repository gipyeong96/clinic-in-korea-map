"""Run one authenticated GSC-to-Slack smoke test without creating content."""
import importlib.util
import json
import os
from pathlib import Path
import sys
from urllib.request import HTTPRedirectHandler, Request, build_opener

OWNER_USER = 'U09UWCHEW15'
ROOT = Path(__file__).resolve().parents[2]


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def slack_api(method, payload, token):
    request = Request(
        'https://slack.com/api/' + method,
        data=json.dumps(payload).encode('utf-8'),
        headers={'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token},
    )
    with build_opener(NoRedirect()).open(request, timeout=15) as response:
        result = json.load(response)
    if result.get('ok') is not True:
        raise RuntimeError('Slack rejected the operation')
    return result


def read_gsc():
    spec = importlib.util.spec_from_file_location('gsc_reader', ROOT / '.github/scripts/gsc-reader.py')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module.collect(include_editorial=True)


def smoke(read_report=read_gsc, send=slack_api, env=os.environ):
    token = env['CLINIC_MAP_SLACK_BOT_TOKEN']
    if not token:
        raise ValueError('Slack token unavailable')
    report = read_report()
    editorial = report['editorialCandidates']
    if report['status'] != 'success' or editorial['status'] not in ('success', 'no_rows'):
        raise ValueError('GSC read incomplete')
    opened = send('conversations.open', {'users': OWNER_USER, 'return_im': True}, token)
    channel = opened['channel']
    channel_id = channel.get('id', '')
    if channel.get('user') != OWNER_USER or channel.get('is_im') is not True or not channel_id.startswith('D'):
        raise ValueError('Expected personal DM was not verified')
    message = ('[영문 맵 · Cloud Run 연결 검증] '
               f"GSC 확정 기간 {editorial['start']} ~ {editorial['end']}, "
               f"가이드 집계 {len(editorial['rows'])}행. 초안 생성과 공개는 이 시험에 포함되지 않습니다.")
    sent = send('chat.postMessage', {'channel': channel_id, 'text': message,
                                   'unfurl_links': False, 'unfurl_media': False}, token)
    if sent.get('channel') != channel_id or not sent.get('ts'):
        raise ValueError('Slack receipt was not verified')


if __name__ == '__main__':
    try:
        smoke()
    except Exception as error:
        print('Editorial smoke failed (' + type(error).__name__ + ')', file=sys.stderr)
        raise SystemExit(1) from None
    print('Editorial smoke passed: GSC read and personal DM confirmed by Slack API')
