import { httpIntercept } from '@ta-x-fetch';

import { startRecording } from './recorder';

describe('dev/capture/recorder', () => {
  beforeEach(() => {
    window.location.href = 'https://www.trueachievements.com/game/X/achievements';
    document.body.innerHTML = '<header><a href="/gamer/Some+Gamer">Some Gamer</a></header>';
    document.cookie = 'GamerID=12345';
    onTestFinished(() => {
      document.cookie = 'GamerID=; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    });
  });

  // An answer the page's fetch got, as http-intercept passes it to its listeners
  const answer = (url: string, body: string, init: RequestInit = {}, status = 200): Promise<Response> =>
    httpIntercept.applyResponseListeners(
      new Request(url, init),
      new Response(body, { status, headers: { 'content-type': 'application/json' } })
    );

  test('should save the answers to the addresses asked for, in order, with what was posted, the gamer taken out', async () => {
    const recording = startRecording(document, '/ajaxfunctions');

    await answer('https://www.trueachievements.com/ajaxfunctions.aspx/AutoSave', '{"d":"Saved by Some Gamer"}', {
      method: 'POST',
      body: '{"gamerId":12345}'
    });
    await answer('https://www.trueachievements.com/game/X', '<p>not this one</p>');
    await answer('https://www.trueachievements.com/ajaxfunctions.aspx/Missing', 'Not found', {}, 404);

    expect(recording.count()).toBe(2);
    expect(JSON.parse(await recording.stop())).toEqual([
      {
        method: 'POST',
        url: '/ajaxfunctions.aspx/AutoSave',
        requestBody: '{"gamerId":0}',
        status: 200,
        contentType: 'application/json',
        body: '{"d":"Saved by Gamertag"}'
      },
      {
        method: 'GET',
        url: '/ajaxfunctions.aspx/Missing',
        status: 404,
        contentType: 'application/json',
        body: 'Not found'
      }
    ]);
  });

  test("should keep a fetch() POST's body, read on the way out, though the request was sent before its answer came", async () => {
    const recording = startRecording(document, '/ajaxfunctions');
    const sent = await httpIntercept.applyRequestListeners(
      new Request('https://www.trueachievements.com/ajaxfunctions.aspx/AutoSave', {
        method: 'POST',
        body: '{"gamerId":12345}'
      })
    );
    await sent.text();

    await httpIntercept.applyResponseListeners(
      sent,
      new Response('{"d":"ok"}', { headers: { 'content-type': 'application/json' } })
    );

    expect(JSON.parse(await recording.stop())).toEqual([
      expect.objectContaining({ method: 'POST', requestBody: '{"gamerId":0}', body: '{"d":"ok"}' })
    ]);
  });

  test('should keep the answer, without what was posted, when the body was used up before it was heard', async () => {
    const recording = startRecording(document, '/ajaxfunctions');
    const used = new Request('https://www.trueachievements.com/ajaxfunctions.aspx/AutoSave', {
      method: 'POST',
      body: '{"gamerId":12345}'
    });
    await used.text();

    await answer('https://www.trueachievements.com/ajaxfunctions.aspx/AutoSave', '{"d":"ok"}');
    await httpIntercept.applyResponseListeners(
      used,
      new Response('{"d":"ok"}', { headers: { 'content-type': 'application/json' } })
    );

    const [, saved] = JSON.parse(await recording.stop()) as Record<string, unknown>[];
    expect(saved).toEqual({
      method: 'POST',
      url: '/ajaxfunctions.aspx/AutoSave',
      status: 200,
      contentType: 'application/json',
      body: '{"d":"ok"}'
    });
  });

  test('should give the page its answer as it was, and stop listening once stopped', async () => {
    const recording = startRecording(document, 'trueachievements.com/');

    const response = await answer('https://www.trueachievements.com/a', 'body');
    await recording.stop();
    await answer('https://www.trueachievements.com/b', 'later');

    expect(await response.text()).toBe('body');
    expect(recording.count()).toBe(1);
    expect(httpIntercept.intercepting).toBe(false);
  });

  test('should take out the gamer at the start of a line, and after an escape in a body that is JSON', async () => {
    const recording = startRecording(document, 'trueachievements.com/');

    await answer('https://www.trueachievements.com/a', '<span>\nSome Gamer</span>\t\r\nSomeGamer');
    await answer('https://www.trueachievements.com/b', String.raw`{"d":"\nSome Gamer 'Some Gamer'12345"}`);

    const file = await recording.stop();
    const [a, b] = JSON.parse(file);

    expect(file).not.toMatch(/some ?gamer|12345/i);
    expect(a.body).toBe('<span>\nGamertag</span>\t\r\nGamertag');
    expect(b.body).toBe(String.raw`{"d":"\nGamertag 'Gamertag'0"}`);
  });

  test("should keep another site's address in full when the match names that site", async () => {
    const recording = startRecording(document, 'psnprofiles.com/guide');

    await answer('https://www.psnprofiles.com/guide/1', 'guide');

    expect(JSON.parse(await recording.stop())[0].url).toBe('https://www.psnprofiles.com/guide/1');
  });

  test('should leave out a request that failed without an answer', async () => {
    const recording = startRecording(document, '/ajaxfunctions');

    await httpIntercept.applyResponseListeners(
      new Request('https://www.trueachievements.com/ajaxfunctions.aspx/AutoSave'),
      Response.error()
    );

    expect(recording.count()).toBe(0);
  });

  test('should refuse to record every request while signed in', () => {
    expect(() => startRecording(document, '')).toThrow('signed in, give the addresses to record');
  });

  test("should record every one of the site's own requests while signed out, and leave other sites out", async () => {
    document.cookie = 'GamerID=; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    document.body.innerHTML = '';
    const recording = startRecording(document, '');

    await answer('https://www.trueachievements.com/a', 'mine');
    await answer('https://ads.example.com/track?id=1', 'ad');
    await answer('https://www.trueachievements.com/b?ad=ads.example.com', 'mine too');

    expect(JSON.parse(await recording.stop()).map(({ url }: { url: string }) => url)).toEqual([
      '/a',
      '/b?ad=ads.example.com'
    ]);
  });

  test("should write a posted form's view state as its name", async () => {
    const recording = startRecording(document, '/multiimagehandler');

    await answer('https://www.trueachievements.com/multiimagehandler.aspx', 'ok', {
      method: 'POST',
      body: '__VIEWSTATE=abc%2Bdef&txtRelatedItemID=8836&__VIEWSTATEGENERATOR=38092CF7&__EVENTVALIDATION=xyz'
    });

    expect(JSON.parse(await recording.stop())[0].requestBody).toBe(
      '__VIEWSTATE=__VIEWSTATE&txtRelatedItemID=8836&__VIEWSTATEGENERATOR=38092CF7&__EVENTVALIDATION=__EVENTVALIDATION'
    );
  });
  test('should shorten long hidden values and blank the gamer panel in an answer that is markup', async () => {
    const recording = startRecording(document, '?sbonly=1');
    const state = 'A'.repeat(400);

    await answer(
      'https://www.trueachievements.com/game/X?sbonly=1',
      `<div class="sidebar"><input type="hidden" name="__VIEWSTATE" value="${state}"><input type="hidden" name="short" value="1"><div class="nav-gamer"><p>Feed for Some Gamer</p></div></div>`
    );
    await answer(
      'https://www.trueachievements.com/missing?sbonly=1',
      `<!DOCTYPE html><html><head></head><body><form><input type="hidden" name="__EVENTVALIDATION" value="${state}"></form></body></html>`
    );
    await answer('https://www.trueachievements.com/json?sbonly=1', '{"html":"<p>left as it came</p>"}');

    const [part, page, json] = JSON.parse(await recording.stop());
    expect(part.body).toBe(
      '<div class="sidebar"><input type="hidden" name="__VIEWSTATE" value="__VIEWSTATE"><input type="hidden" name="short" value="1"><div class="nav-gamer"></div></div>'
    );
    expect(page.body).toBe(
      '<!DOCTYPE html>\n<html><head></head><body><form><input type="hidden" name="__EVENTVALIDATION" value="__EVENTVALIDATION"></form></body></html>'
    );
    expect(json.body).toBe('{"html":"<p>left as it came</p>"}');
  });

  test('should save the answers it could read when one body fails partway, and count the one left out', async () => {
    const recording = startRecording(document, 'trueachievements.com/');
    const cancelled = new ReadableStream({
      pull: (controller) => controller.error(new Error('aborted'))
    });

    await answer('https://www.trueachievements.com/a', 'kept');
    await httpIntercept.applyResponseListeners(
      new Request('https://www.trueachievements.com/b'),
      new Response(cancelled, { headers: { 'content-type': 'application/json' } })
    );
    await answer('https://www.trueachievements.com/c', 'also kept');

    expect(JSON.parse(await recording.stop()).map(({ body }: { body: string }) => body)).toEqual(['kept', 'also kept']);
    expect(recording.lost()).toBe(1);
  });
  test("should write the gamer's score in request keys as 0, and the HashKey cookie as HashKey", async () => {
    document.body.insertAdjacentHTML(
      'beforeend',
      '<nav class="nav-primary"><div class="gamer"><div class="info"><small>1,234,567</small></div></div></nav>'
    );
    document.cookie = 'HashKey=s3cr3tvalue';
    onTestFinished(() => {
      document.cookie = 'HashKey=; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    });
    const recording = startRecording(document, '/true-api');

    await answer(
      'https://www.trueachievements.com/true-api/livehtml/gamerheader',
      '{"key":"1234567_0_5_18","score":"1,234,567","other":"91234567"}',
      { method: 'POST', body: '{"key":"1234567_0_5_18","HashKey":"s3cr3tvalue"}' }
    );

    const [json] = JSON.parse(await recording.stop());
    expect(json.requestBody).toBe('{"key":"0_0_5_18","HashKey":"HashKey"}');
    expect(json.body).toBe('{"key":"0_0_5_18","score":"0","other":"91234567"}');
  });

  test("should leave a small score's digits alone outside request keys", async () => {
    document.body.insertAdjacentHTML(
      'beforeend',
      '<nav class="nav-primary"><div class="gamer"><div class="info"><small>512</small></div></div></nav>'
    );
    const recording = startRecording(document, '/true-api');

    await answer(
      'https://www.trueachievements.com/true-api/livehtml/gamerheader',
      '{"key":"512_0_5_18","count":"512"}',
      {
        method: 'POST',
        body: '{"key":"512_0_5_18","page":"512"}'
      }
    );

    const [json] = JSON.parse(await recording.stop());
    expect(json.requestBody).toBe('{"key":"0_0_5_18","page":"512"}');
    expect(json.body).toBe('{"key":"0_0_5_18","count":"512"}');
  });

  test("should give people's writing sent as markup lorem ipsum, keeping its links and other values", async () => {
    const recording = startRecording(document, '/ajaxfunctions');
    const sent = {
      AutoSaveOptions: {
        AutoSaveID: '29225',
        Content: '<p>Collect the hidden orb <a href="/a/1/x">Orb Hunter</a></p>',
        System: 'Walkthrough'
      }
    };

    await answer('https://www.trueachievements.com/ajaxfunctions.aspx/AutoSave', '{"d":""}', {
      method: 'POST',
      body: JSON.stringify(sent)
    });

    const [json] = JSON.parse(await recording.stop());
    const { AutoSaveOptions } = JSON.parse(json.requestBody);
    expect(AutoSaveOptions.AutoSaveID).toBe('29225');
    expect(AutoSaveOptions.System).toBe('Walkthrough');
    expect(AutoSaveOptions.Content).toMatch(/^<p>\w+ \w{3} \w{6} \w{3} <a href="\/a\/1\/x">Orb Hunter<\/a><\/p>$/);
    expect(AutoSaveOptions.Content).not.toContain('Collect');
  });

  test('should leave a JSON body with no markup in it as it was sent', async () => {
    const recording = startRecording(document, '/ajaxfunctions');

    await answer('https://www.trueachievements.com/ajaxfunctions.aspx/X', '{}', {
      method: 'POST',
      body: '{ "a": "plain text" }'
    });

    const [json] = JSON.parse(await recording.stop());
    expect(json.requestBody).toBe('{ "a": "plain text" }');
  });

  test('should scrub the score when the header is added after recording starts', async () => {
    // Start without header, signed out (so startRecording doesn't throw)
    document.cookie = 'GamerID=; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    document.body.innerHTML = '';
    const recording = startRecording(document, '/true-api');

    // Add the header after recording starts (mimics on-load recording path where header appears as page loads)
    document.body.insertAdjacentHTML(
      'beforeend',
      '<nav class="nav-primary"><div class="gamer"><div class="info"><small>1,234,567</small></div></div></nav>'
    );

    await answer(
      'https://www.trueachievements.com/true-api/livehtml/gamerheader',
      '{"score":"1,234,567","key":"1234567_0_5"}',
      { method: 'POST', body: '{"key":"1234567_0_5"}' }
    );

    const [json] = JSON.parse(await recording.stop());
    expect(json.body).toContain('"score":"0"');
    expect(json.body).not.toContain('1234567');
    expect(json.requestBody).toBe('{"key":"0_0_5"}');
  });
});
