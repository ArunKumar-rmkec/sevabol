import { expect, test } from '@playwright/test';
import { installSpeechMock } from './helpers/mockSpeech';

test.describe('SevaBol V2 E2E flows', () => {
  test('(a) hands-free: mic transitions speaking -> listening automatically with no click', async ({
    page,
  }) => {
    await installSpeechMock(page, { speakDurationMs: 500 });
    await page.addInitScript(() => {
      window.localStorage.setItem('sevabol_lang_v1', 'en');
    });

    await page.goto('./', { waitUntil: 'domcontentloaded' });

    const mic = page.getByTestId('mic-button');
    await expect(mic).toHaveAttribute('data-state', 'speaking');
    await expect(mic).toHaveAttribute('data-state', 'listening');

    const startCount1 = await page.evaluate(
      () => (window as unknown as { __mockSpeech: { startCount: number } }).__mockSpeech.startCount,
    );
    expect(startCount1).toBe(1);

    // Emit a user utterance without clicking the mic; bot asks for 12-digit number and auto-listens again
    await page.evaluate(() => {
      (window as unknown as { __mockSpeech: { emitResult: (t: string) => void } }).__mockSpeech.emitResult(
        'check my electricity bill',
      );
    });

    await expect(page.getByTestId('reply')).toContainText('12-digit');
    await expect(mic).toHaveAttribute('data-state', 'speaking');
    await expect(mic).toHaveAttribute('data-state', 'listening');

    const startCount2 = await page.evaluate(
      () => (window as unknown as { __mockSpeech: { startCount: number } }).__mockSpeech.startCount,
    );
    expect(startCount2).toBe(2);
  });

  test('(b) voice-first language choice: hears "தமிழ்" and starts Tamil flow', async ({
    page,
  }) => {
    await installSpeechMock(page, {
      speakDurationMs: 100,
      script: [{ type: 'result', transcript: 'தமிழ்', delayMs: 50 }],
    });

    await page.goto('./');

    // Starts on picker, hears "தமிழ்" automatically, and opens Tamil flow
    await expect(page.getByTestId('reply')).toContainText('வணக்கம்!');
    await expect(page.getByTestId('reply')).toContainText('சேவாபோல்');

    const savedLang = await page.evaluate(() =>
      window.localStorage.getItem('sevabol_lang_v1'),
    );
    expect(savedLang).toBe('ta');
  });

  test('(b2) language picker uses navigator/saved language and rotates on re-prompt', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'language', {
        configurable: true,
        get: () => 'hi-IN',
      });
    });
    await installSpeechMock(page, {
      speakDurationMs: 60,
      script: [
        { type: 'error', error: 'no-speech', delayMs: 20 },
        { type: 'result', transcript: 'tamizh', delayMs: 30 },
      ],
    });

    await page.goto('./');

    await expect(page.getByTestId('reply')).toContainText('வணக்கம்!');
    const startedLangs = await page.evaluate(
      () => (window as unknown as { __mockSpeech: { startedLangs: string[] } }).__mockSpeech.startedLangs,
    );
    expect(startedLangs[0]).toBe('hi-IN');
    expect(startedLangs[1]).toBe('en-IN');
  });

  test('(c) keypad fallback: 3 garbage utterances trigger keypad, then keypad digits continue flow', async ({
    page,
  }) => {
    await installSpeechMock(page, {
      speakDurationMs: 80,
      script: [
        { type: 'result', transcript: 'check bill', delayMs: 30 },
        { type: 'result', transcript: 'blah one', delayMs: 30 },
        { type: 'result', transcript: 'blah two', delayMs: 30 },
        { type: 'result', transcript: 'blah three', delayMs: 30 },
      ],
    });
    await page.addInitScript(() => {
      window.localStorage.setItem('sevabol_lang_v1', 'en');
    });

    await page.goto('./');

    // After 3 failures (2 retries), keypad appears
    const keypad = page.locator('.keypad-card');
    await expect(keypad).toBeVisible();

    // Enter 12 digits via keypad buttons
    for (const digit of '041234567890') {
      await keypad.getByRole('button', { name: digit, exact: true }).click();
    }
    await keypad.locator('.keypad-submit').click();

    await expect(page.getByTestId('reply')).toContainText('041 234 567 890');
  });

  test('(d) mic error states: not-allowed, no-speech, network, and unsupported browser', async ({
    page,
  }) => {
    // 1. not-allowed -> denied
    await installSpeechMock(page, {
      speakDurationMs: 60,
      script: [{ type: 'error', error: 'not-allowed', delayMs: 20 }],
    });
    await page.addInitScript(() => {
      window.localStorage.setItem('sevabol_lang_v1', 'en');
    });
    await page.goto('./');

    const deniedBanner = page.getByTestId('mic-error');
    await expect(deniedBanner).toBeVisible();
    await expect(deniedBanner).toHaveAttribute('data-error', 'denied');
    await expect(page.getByTestId('mic-error-retry')).toBeVisible();
    await expect(page.getByTestId('demo-input')).toBeVisible();

    // 2. no-speech -> gentle banner + text fallback
    await installSpeechMock(page, {
      speakDurationMs: 60,
      script: [{ type: 'error', error: 'no-speech', delayMs: 20 }],
    });
    await page.goto('./');

    const noSpeechBanner = page.getByTestId('mic-error');
    await expect(noSpeechBanner).toBeVisible();
    await expect(noSpeechBanner).toHaveAttribute('data-error', 'no-speech');
    await expect(page.getByTestId('demo-input')).toBeVisible();

    // 3. network -> network banner + retry + text fallback
    await installSpeechMock(page, {
      speakDurationMs: 60,
      script: [{ type: 'error', error: 'network', delayMs: 20 }],
    });
    await page.goto('./');

    const networkBanner = page.getByTestId('mic-error');
    await expect(networkBanner).toBeVisible();
    await expect(networkBanner).toHaveAttribute('data-error', 'network');
    await expect(page.getByTestId('mic-error-retry')).toBeVisible();
    await expect(page.getByTestId('demo-input')).toBeVisible();
  });

  test('(d2) unsupported browser shows Chrome banner, text input outside demo mode, and keypad on digit step', async ({
    page,
  }) => {
    await installSpeechMock(page, { supported: false, speakDurationMs: 50 });
    await page.addInitScript(() => {
      window.localStorage.setItem('sevabol_lang_v1', 'en');
    });

    await page.goto('./');

    const banner = page.getByTestId('mic-error');
    await expect(banner).toBeVisible();
    await expect(banner).toHaveAttribute('data-error', 'unsupported');
    await expect(page.getByTestId('chrome-badge')).toContainText('Chrome');

    // Text input fallback is visible even without ?demo=1 and submits through the same pipeline
    const textInput = page.getByTestId('demo-input');
    await expect(textInput).toBeVisible();
    await textInput.fill('check bill');
    await page.getByTestId('demo-send').click();

    await expect(page.getByTestId('reply')).toContainText('12-digit');
    await expect(page.locator('.keypad-card')).toBeVisible();
  });

  test('(e) full ?demo=1 flow: bill -> pay yes -> receipt and "no" cancel path', async ({
    page,
  }) => {
    await installSpeechMock(page, { supported: false, speakDurationMs: 40 });
    await page.goto('./?demo=1');

    // Language picker also accepts ?demo=1 input
    await page.getByTestId('demo-input').fill('english');
    await page.getByTestId('demo-send').click();
    await expect(page.getByTestId('reply')).toContainText("I'm SevaBol");

    // Step 1: check/pay bill 041234567890 -> confirm yes -> cancel with no
    await page.getByTestId('demo-input').fill('pay bill 041234567890');
    await page.getByTestId('demo-send').click();
    await expect(page.getByTestId('reply')).toContainText('041 234 567 890');

    await page.getByTestId('demo-input').fill('yes');
    await page.getByTestId('demo-send').click();
    await expect(page.getByTestId('reply')).toContainText('Shall I pay it with UPI?');

    // Cancel path ('no')
    await page.getByTestId('demo-input').fill('no');
    await page.getByTestId('demo-send').click();
    await expect(page.getByTestId('reply')).toContainText('Payment cancelled');
    await expect(page.getByTestId('receipt-card')).toHaveCount(0);

    // Pay yes -> UPI modal -> Receipt card
    await page.getByTestId('demo-input').fill('pay it');
    await page.getByTestId('demo-send').click();
    await expect(page.getByTestId('reply')).toContainText('Shall I pay it with UPI?');

    await page.getByTestId('demo-input').fill('yes');
    await page.getByTestId('demo-send').click();

    await expect(page.getByTestId('upi-screen')).toBeVisible();
    await page.getByTestId('upi-confirm').click();

    await expect(page.getByTestId('receipt-card')).toBeVisible();
    await expect(page.getByTestId('receipt-card')).toContainText('640');
    await expect(page.getByTestId('reply')).toContainText('Paid. ₹640.');
  });

  test('(f) ?demo=1 power cut complaint flow shows complaint-card and logs history', async ({
    page,
  }) => {
    await installSpeechMock(page, { supported: false, speakDurationMs: 40 });
    await page.goto('./?demo=1');

    await page.getByTestId('lang-en').click();
    await page.getByTestId('demo-input').fill('power cut');
    await page.getByTestId('demo-send').click();
    await expect(page.getByTestId('reply')).toContainText('area');

    await page.getByTestId('demo-input').fill('Anna Nagar');
    await page.getByTestId('demo-send').click();
    await expect(page.getByTestId('reply')).toContainText('Anna Nagar');

    await page.getByTestId('demo-input').fill('yes');
    await page.getByTestId('demo-send').click();

    const card = page.getByTestId('complaint-card');
    await expect(card).toBeVisible();
    await expect(card).toContainText(/TN-PC-\d{5}/);
    await expect(card).toContainText('Anna Nagar');
    await expect(card).toContainText('Registered');
    await expect(card).toContainText('SMS sent');
    await expect(page.getByTestId('history')).toContainText('Anna Nagar');
  });

  test('(g) ?demo=1 shows how-it-works strip, sample chips, and live engine trace (hidden outside demo)', async ({
    page,
  }) => {
    await installSpeechMock(page, { supported: false, speakDurationMs: 40 });
    await page.addInitScript(() => {
      window.localStorage.setItem('sevabol_lang_v1', 'en');
    });

    // Outside ?demo=1, demo-only strip and trace must not render
    await page.goto('./');
    await expect(page.getByTestId('how-it-works')).toHaveCount(0);
    await expect(page.getByTestId('engine-trace')).toHaveCount(0);

    // Inside ?demo=1, strip, 5 sample chips, and live engine trace work
    await page.goto('./?demo=1');
    await expect(page.getByTestId('how-it-works')).toBeVisible();
    await expect(page.getByTestId('engine-trace')).toBeVisible();
    const chips = page.getByTestId('sample-chip');
    await expect(chips).toHaveCount(5);

    // Click "Pay bill" chip ("Pay bill 041234567890")
    await chips.nth(1).click();
    await expect(page.getByTestId('reply')).toContainText('041 234 567 890');
    await expect(page.getByTestId('engine-trace')).toContainText('bill_pay');
    await expect(page.getByTestId('engine-trace')).toContainText('041234567890');
    await expect(page.getByTestId('engine-trace')).toContainText('confirm_consumer_number');
  });

  test('(h) accessibility: aria-live, status role, aria-labels on buttons, and large-text toggle (~1.3x)', async ({
    page,
  }) => {
    await installSpeechMock(page, { supported: false, speakDurationMs: 40 });
    await page.addInitScript(() => {
      window.localStorage.setItem('sevabol_lang_v1', 'ta');
    });

    await page.goto('./?demo=1');

    // Reply caption container has aria-live="polite" and listening hint has role="status"
    await expect(page.locator('.reply-card')).toHaveAttribute('aria-live', 'polite');
    await expect(page.getByTestId('mic-status')).toHaveAttribute('role', 'status');
    await expect(page.getByTestId('mic-button')).toHaveAttribute('aria-pressed', 'false');

    // Every visible button has a non-empty aria-label
    const missingLabels = await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      return buttons
        .filter((btn) => !(btn.getAttribute('aria-label') || '').trim())
        .map((btn) => btn.outerHTML);
    });
    expect(missingLabels).toEqual([]);

    // Large-text toggle scales reply caption text ~1.3x and persists in localStorage
    const replyEl = page.getByTestId('reply');
    const baseSize = await replyEl.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));

    const toggle = page.getByTestId('large-text-toggle');
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');

    const largeSize = await replyEl.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(largeSize / baseSize).toBeGreaterThanOrEqual(1.25);
    expect(largeSize / baseSize).toBeLessThanOrEqual(1.4);

    // Persists across reload
    await page.reload();
    await expect(page.getByTestId('large-text-toggle')).toHaveAttribute('aria-pressed', 'true');
  });

  test('(i) ?demo=1 Reset demo clears history, paid list, cards, and keeps language; Clear history clears paid list', async ({
    page,
  }) => {
    await installSpeechMock(page, { supported: false, speakDurationMs: 40 });
    await page.addInitScript(() => {
      window.localStorage.setItem('sevabol_lang_v1', 'en');
    });

    // Outside ?demo=1, reset-demo must not render
    await page.goto('./');
    await expect(page.getByTestId('reset-demo')).toHaveCount(0);

    // Pre-seed sevabol_paid_v1 and open ?demo=1 -> paid list must be cleared on load
    await page.evaluate(() => {
      window.localStorage.setItem('sevabol_paid_v1', JSON.stringify(['041234567890']));
    });
    await page.goto('./?demo=1');
    const resetBtn = page.getByTestId('reset-demo');
    await expect(resetBtn).toBeVisible();
    await expect(resetBtn).toHaveText('Reset demo');
    const paidOnLoad = await page.evaluate(() =>
      window.localStorage.getItem('sevabol_paid_v1'),
    );
    expect(paidOnLoad).toBeNull();

    // Pay Ravi Kumar (041234567890)
    await page.getByTestId('demo-input').fill('pay bill 041234567890');
    await page.getByTestId('demo-send').click();
    await page.getByTestId('demo-input').fill('yes');
    await page.getByTestId('demo-send').click();
    await page.getByTestId('demo-input').fill('yes');
    await page.getByTestId('demo-send').click();
    await page.getByTestId('upi-confirm').click();

    await expect(page.getByTestId('receipt-card')).toBeVisible();
    await expect(page.getByTestId('history')).toBeVisible();
    const paidAfterPay = await page.evaluate(() =>
      window.localStorage.getItem('sevabol_paid_v1'),
    );
    expect(paidAfterPay).toContain('041234567890');

    // Click Reset demo -> clears history, paid list, cards, returns to greeting, keeps chosen language
    await resetBtn.click();
    await expect(page.getByTestId('receipt-card')).toHaveCount(0);
    await expect(page.locator('.bill-card')).toHaveCount(0);
    await expect(page.getByTestId('history')).toHaveCount(0);
    await expect(page.getByTestId('reply')).toContainText("I'm SevaBol");
    await expect(page.getByTestId('engine-trace')).toContainText('state: greeting');
    await expect(page.getByTestId('lang-en')).toHaveAttribute('aria-pressed', 'true');
    const paidAfterReset = await page.evaluate(() =>
      window.localStorage.getItem('sevabol_paid_v1'),
    );
    expect(paidAfterReset).toBeNull();

    // Check Ravi's bill again -> shows unpaid
    await page.getByTestId('demo-input').fill('check bill 041234567890');
    await page.getByTestId('demo-send').click();
    await page.getByTestId('demo-input').fill('yes');
    await page.getByTestId('demo-send').click();
    await expect(page.locator('.bill-card')).toBeVisible();
    await expect(page.locator('.bill-card')).toContainText('Unpaid');
    await expect(page.getByTestId('reply')).toContainText('unpaid');

    // Pay again and test Clear history button also clears sevabol_paid_v1
    await page.getByTestId('demo-input').fill('yes');
    await page.getByTestId('demo-send').click();
    await page.getByTestId('upi-confirm').click();
    await expect(page.getByTestId('receipt-card')).toBeVisible();
    await page.locator('.history-clear-btn').click();
    await expect(page.getByTestId('history')).toHaveCount(0);
    const paidAfterClear = await page.evaluate(() =>
      window.localStorage.getItem('sevabol_paid_v1'),
    );
    expect(paidAfterClear).toBeNull();

    // After Clear history, Ravi shows unpaid again
    await page.getByTestId('demo-input').fill('check bill 041234567890');
    await page.getByTestId('demo-send').click();
    await page.getByTestId('demo-input').fill('yes');
    await page.getByTestId('demo-send').click();
    await expect(page.locator('.bill-card')).toContainText('Unpaid');
  });

  test('(j) mid-flow language switch re-asks current prompt in new language and resumes listening', async ({
    page,
  }) => {
    await installSpeechMock(page, { speakDurationMs: 250 });
    await page.addInitScript(() => {
      window.localStorage.setItem('sevabol_lang_v1', 'en');
    });

    await page.goto('./');

    const mic = page.getByTestId('mic-button');
    await expect(mic).toHaveAttribute('data-state', 'listening');

    // Say "my bill" in English -> asks 12-digit number and returns to listening
    await page.evaluate(() => {
      (window as unknown as { __mockSpeech: { emitResult: (t: string) => void } }).__mockSpeech.emitResult(
        'my bill',
      );
    });
    await expect(page.getByTestId('reply')).toContainText('12-digit');
    await expect(mic).toHaveAttribute('data-state', 'listening');

    // Tap the Hindi pill mid-flow -> speaks Hindi ask-number prompt and resumes listening automatically
    await page.getByTestId('lang-hi').click();
    await expect(page.getByTestId('reply')).toContainText('12 अंकों का बिजली नंबर');
    await expect(mic).toHaveAttribute('data-state', 'speaking');
    await expect(mic).toHaveAttribute('data-state', 'listening');

    const startedLangs = await page.evaluate(
      () => (window as unknown as { __mockSpeech: { startedLangs: string[] } }).__mockSpeech.startedLangs,
    );
    expect(startedLangs[startedLangs.length - 1]).toBe('hi-IN');
  });

  test('(k) no horizontal overflow across 320/360/390 x ta/hi/en x large-text on/off x demo on/off', async ({
    page,
  }) => {
    await installSpeechMock(page, { supported: true, speakDurationMs: 40 });
    await page.addInitScript(() => {
      window.localStorage.setItem('sevabol_lang_v1', 'en');
    });

    const widths = [320, 360, 390] as const;
    const langs = ['ta', 'hi', 'en'] as const;

    for (const demo of [false, true]) {
      await page.goto(demo ? './?demo=1' : './');
      await expect(page.getByTestId('reply')).toBeVisible();

      for (const large of [false, true]) {
        const toggle = page.getByTestId('large-text-toggle');
        const currentLarge = (await toggle.getAttribute('aria-pressed')) === 'true';
        if (currentLarge !== large) {
          await toggle.click();
        }
        await expect(toggle).toHaveAttribute('aria-pressed', large ? 'true' : 'false');

        for (const lang of langs) {
          await page.getByTestId(`lang-${lang}`).click();

          for (const width of widths) {
            await page.setViewportSize({ width, height: 800 });

            const metrics = await page.evaluate(() => {
              const doc = document.documentElement;
              const vw = doc.clientWidth;
              const overflowing = Array.from(document.querySelectorAll('main *'))
                .filter((el) => {
                  const style = getComputedStyle(el);
                  if (style.display === 'none' || style.visibility === 'hidden') return false;
                  const rect = el.getBoundingClientRect();
                  if (rect.width === 0 && rect.height === 0) return false;
                  return rect.right > vw + 0.5 || rect.left < -0.5;
                })
                .map((el) => ({
                  tag: el.tagName,
                  cls: el.className,
                  left: el.getBoundingClientRect().left,
                  right: el.getBoundingClientRect().right,
                  vw,
                }));

              const smallButtons = Array.from(document.querySelectorAll('main button'))
                .filter((btn) => {
                  const style = getComputedStyle(btn);
                  if (style.display === 'none' || style.visibility === 'hidden') return false;
                  const rect = btn.getBoundingClientRect();
                  return rect.width > 0 && rect.height > 0 && (rect.height < 39.5 || rect.width < 39.5);
                })
                .map((btn) => ({
                  cls: btn.className,
                  w: btn.getBoundingClientRect().width,
                  h: btn.getBoundingClientRect().height,
                }));

              return {
                scrollWidth: doc.scrollWidth,
                clientWidth: vw,
                overflowing,
                smallButtons,
              };
            });

            expect(
              metrics.scrollWidth,
              `scrollWidth <= clientWidth failed for demo=${demo} large=${large} lang=${lang} width=${width}`,
            ).toBeLessThanOrEqual(metrics.clientWidth);
            expect(
              metrics.overflowing,
              `element overflow for demo=${demo} large=${large} lang=${lang} width=${width}`,
            ).toEqual([]);
            expect(
              metrics.smallButtons,
              `touch target < 40px for demo=${demo} large=${large} lang=${lang} width=${width}`,
            ).toEqual([]);
          }
        }
      }
    }
  });

  test('(l) complaint area picker appears after 3 invalid attempts and submits selected area', async ({
    page,
  }) => {
    await installSpeechMock(page, { supported: false, speakDurationMs: 40 });
    await page.addInitScript(() => {
      window.localStorage.setItem('sevabol_lang_v1', 'en');
    });

    await page.goto('./?demo=1');
    await page.getByTestId('demo-input').fill('power cut');
    await page.getByTestId('demo-send').click();

    for (const bad of ['hello', 'yes', 'xy']) {
      await page.getByTestId('demo-input').fill(bad);
      await page.getByTestId('demo-send').click();
    }

    const picker = page.getByTestId('area-picker');
    await expect(picker).toBeVisible();
    await expect(page.getByTestId('area-option')).toHaveCount(5);
    await expect(page.getByTestId('demo-input')).toBeVisible();

    await page.getByTestId('area-option').first().click();
    await expect(page.getByTestId('reply')).toContainText('Anna Nagar');
    await page.getByTestId('demo-input').fill('yes');
    await page.getByTestId('demo-send').click();
    await expect(page.getByTestId('complaint-card')).toContainText('Anna Nagar');
  });

  test('(m) first-launch audio unlock shows tap-to-start on speak error and unlocks hands-free on click', async ({
    page,
  }) => {
    await installSpeechMock(page, {
      speakDurationMs: 200,
      failFirstSpeak: true,
    });
    await page.addInitScript(() => {
      window.localStorage.setItem('sevabol_lang_v1', 'ta');
    });

    await page.goto('./');

    const tapBtn = page.getByTestId('tap-to-start');
    await expect(tapBtn).toBeVisible();
    await expect(tapBtn).toContainText('தொடங்க தட்டவும்');

    // Mic stays idle until user taps to start
    const mic = page.getByTestId('mic-button');
    await expect(mic).toHaveAttribute('data-state', 'idle');

    // Tapping unlocks audio, speaks greeting, and resumes hands-free listening
    await tapBtn.click();
    await expect(tapBtn).toHaveCount(0);
    await expect(mic).toHaveAttribute('data-state', 'speaking');
    await expect(mic).toHaveAttribute('data-state', 'listening');

    // In ?demo=1 mode, tap-to-start must not appear even if speak fails
    await installSpeechMock(page, {
      speakDurationMs: 100,
      failFirstSpeak: true,
    });
    await page.goto('./?demo=1');
    await expect(page.getByTestId('tap-to-start')).toHaveCount(0);
  });
});
