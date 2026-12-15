// Run from the Iris UI root after pnpm install. Uses Playwright Chromium in a temporary profile.
// Tests execute the workspace sources with local callbacks only, without a backend or a server.
/* oxlint-disable typescript/require-await -- Host callbacks must return promises even when today's test response is immediate. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { after, before, test } from 'node:test'

import { build } from 'esbuild'
import { chromium } from 'playwright'
let browser, source
before(async () => {
  const items = JSON.parse(fs.readFileSync('registry.json', 'utf8')).items
  const imports = [
    'LoginCentered',
    'EnergyDial',
    'SignIn',
    'SignupForm',
    'AccountSecurity',
    'OrganizationMembers',
    'KanbanBoard',
    'CollectionViews',
    'CapacityWorkspace',
    'DatePicker',
    'PackageCommand',
  ]
  const entry = imports
    .map((n) => {
      const i = items.find((item) => item.meta.export === n)
      return `export { ${n} } from "./${i.dir}/${i.name}"`
    })
    .join('\n')
  source = (
    await build({
      stdin: {
        contents: `export { isEmail } from "./src/lib/auth-flow"\nexport { IrisEnergyProvider, useEnergyToast } from "./src/lib/energy"\nexport * as React from "react"\nexport {createRoot} from "react-dom/client"\n${entry}`,
        resolveDir: process.cwd(),
      },
      bundle: true,
      jsx: 'automatic',
      write: false,
      globalName: 'Iris',
      format: 'iife',
      define: { 'process.env.NODE_ENV': '"production"' },
    })
  ).outputFiles[0].text
  browser = await chromium.launch()
})
after(async () => {
  await browser?.close()
})
async function mount(t, render) {
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  t.after(() => page.close())
  page.setDefaultTimeout(4000)
  await page.route('**/*', (route) => route.abort())
  await page.setContent('<div id="mount"></div>')
  await page.addScriptTag({ content: source })
  await page.evaluate(() => {
    window.events = []
    const root = Iris.createRoot(document.querySelector('#mount'))
    window.unmount = () => root.unmount()
    window.draw = (name, props) => root.render(Iris.React.createElement(Iris[name], props))
    window.refuse = () => {
      throw Object.assign(new Error('Needs proof'), { name: 'IdentityRequired' })
    }
  })
  if (render) await page.evaluate(render)
  if (render) await page.locator('#mount > *').first().waitFor({ state: 'attached' })
  return {
    page,
    button: (name) => page.getByRole('button', { name, exact: true }).first(),
    read: () => page.evaluate(() => events),
  }
}
const settle = (page) =>
  page.evaluate(
    async () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
  )
for (const action of ['cancel', 'escape', 'unmount', 'approve']) {
  test(`F-01 Pending proof after ${action}`, async (t) => {
    const { page, button, read } = await mount(t, () =>
      draw('AccountSecurity', {
        passkeys: [],
        onAddPasskey: async () => {
          events.push('add')
          if (events.length === 1) refuse()
        },
        identityWays: ['password'],
        onConfirmIdentity: async () => new Promise((resolve) => (window.finish = resolve)),
      }),
    )
    await button('Add a passkey').click()
    await page.locator('input[type=password]').fill('sample')
    await button('Continue').click()
    await page.waitForFunction(() => !!window.finish)
    if (action === 'cancel') await button('Cancel').click()
    if (action === 'escape') await page.keyboard.press('Escape')
    if (action === 'unmount') await page.evaluate(() => unmount())
    await page.evaluate(() => window.finish())
    await settle(page)
    assert.deepEqual(await read(), action === 'approve' ? ['add', 'add'] : ['add'])
  })
}
test('F-01 Concurrent refusals settle after cancellation', async (t) => {
  const { page, button } = await mount(t, () =>
    draw('AccountSecurity', {
      passkeys: [],
      sessions: [{ id: 'one', device: 'test' }],
      onRevokeOtherSessions: async () => new Promise((_, r) => (window.t2 = r)),
      onAddPasskey: async () => new Promise((_, r) => (window.t1 = r)),
      identityWays: ['password'],
      onConfirmIdentity: async () => {},
    }),
  )
  await button('Add a passkey').click()
  const other = button('Sign out everywhere else')
  if (await other.isEnabled()) await other.click()
  await page.evaluate(() => {
    for (const r of [window.t1, window.t2])
      r?.(Object.assign(new Error('asked'), { name: 'IdentityRequired' }))
  })
  await button('Cancel').click()
  await settle(page)
  assert.equal(await page.locator('button[aria-busy=true]').count(), 0)
})
test('F-02 Re-authentication preserves password whitespace', async (t) => {
  const { page, button, read } = await mount(t, () =>
    draw('AccountSecurity', {
      passkeys: [],
      onAddPasskey: async () => {
        if (!events.length) refuse()
      },
      identityWays: ['password'],
      onConfirmIdentity: async (_, v) => {
        events.push(v)
      },
    }),
  )
  await button('Add a passkey').click()
  await page.locator('input[type=password]').fill(' sample ')
  await button('Continue').click()
  assert.deepEqual(await read(), [' sample '])
})
test('F-03 A resumed second factor cannot restart into a simulated first step', async (t) => {
  const { page, button, read } = await mount(t, () =>
    draw('SignIn', {
      resume: { secondFactor: ['totp'] },
      onSecondFactor: async () => {},
      onSignIn: () => events.push('signed in'),
    }),
  )
  if (await button('Start over').count()) await button('Start over').click()
  await settle(page)
  const passkey = button('Sign in with a passkey')
  if ((await passkey.isVisible()) && (await passkey.isEnabled())) {
    await passkey.click()
    await page.waitForTimeout(1400)
  }
  assert.deepEqual(await read(), [])
})
const fill = async (page) => {
  for (const [key, value] of [
    ['name', 'Example Person'],
    ['email', 'example@example.org'],
    ['password', 'Example 123!'],
  ])
    await page.locator(`input[name=${key}]`).fill(value)
}
test('F-04 Provider-only signup cannot claim email registration', async (t) => {
  const { page, read } = await mount(t, () =>
    draw('SignupForm', { onProvider: async () => {}, onSignUp: () => events.push('done') }),
  )
  const submit = page.locator('form button[type=submit]')
  if ((await submit.isVisible()) && (await submit.isEnabled())) {
    await fill(page)
    await submit.click()
    await page.waitForTimeout(950)
  }
  assert.deepEqual(await read(), [])
})
test('F-04 A rejected creation can retry and only a verified code completes', async (t) => {
  const { page, read } = await mount(t, () =>
    draw('SignupForm', {
      onSubmit: () => {
        events.push('submit')
        if (events.length === 1) throw new Error('refused')
        return { confirmEmail: 'code' }
      },
      onConfirmCode: async (a, c) => events.push([a, c]),
      onSignUp: () => events.push('done'),
    }),
  )
  await fill(page)
  const submit = page.locator('form button[type=submit]')
  await submit.click()
  await page.getByText('refused', { exact: true }).first().waitFor({ state: 'attached' })
  await submit.click()
  const otp = page.locator('input[inputmode=numeric]').first()
  await otp.pressSequentially('123456')
  await page.waitForFunction(() => events.includes('done'))
  assert.deepEqual(await read(), ['submit', 'submit', ['example@example.org', '123456'], 'done'])
})
test('F-05 Invites never send a withdrawn role', async (t) => {
  const { page, read } = await mount(t, () => {
    window.update = (role) =>
      draw('OrganizationMembers', {
        members: [],
        roles: [{ value: role, label: role }],
        onInvite: async (_, r) => events.push(r),
      })
    update('admin')
  })
  await page.evaluate(() => update('member'))
  await settle(page)
  await page.locator('input[name=email]').fill('example@example.org')
  await page.locator('form button[type=submit]').click()
  assert.deepEqual(await read(), ['member'])
})
test('F-06 Parent round trips preserve unique IDs', async (t) => {
  const { page, read } = await mount(t, () => {
    window.update = (records) =>
      draw('CollectionViews', {
        records,
        onRecordsChange: (rows) => {
          events.push(rows.map((x) => x.id))
          update(rows)
        },
      })
    update([])
  })
  await page
    .getByRole('button', { name: /New card in/ })
    .first()
    .click()
  for (const s of ['First', 'Second']) {
    const field = page.getByPlaceholder('Title, then Enter')
    await field.fill(s)
    await field.press('Enter')
    await settle(page)
  }
  assert.equal(new Set((await read()).at(-1)).size, 2)
})
for (const replace of [false, true]) {
  test(
    replace
      ? 'F-07 A rejected move respects newer items'
      : 'Rejected move restores original column',
    async (t) => {
      const { page } = await mount(t, () => {
        window.update = (column) =>
          draw('KanbanBoard', {
            columns: ['a', 'b', 'c'].map((id) => ({ id, label: id })),
            items: [{ id: 'one', title: 'One', column }],
            onMove: async () => new Promise((_, reject) => (window.fail = reject)),
          })
        update('a')
      })
      await page.locator('[data-kanban-card=one]').press('Alt+ArrowRight')
      const column = (id) => page.locator(`[data-kanban-column=${id}] [data-kanban-card=one]`)
      await column('b').waitFor()
      if (replace) {
        await page.evaluate(() => update('c'))
        await column('c').waitFor()
      }
      await page.evaluate(() => {
        window.fail(new Error('rejected'))
      })
      await settle(page)
      assert.equal(await column(replace ? 'c' : 'a').count(), 1)
    },
  )
}
test('F-08 Held routine updates are readable at Low', async (t) => {
  const { page, button } = await mount(t, () => draw('CapacityWorkspace', { defaultLevel: 25 }))
  await button('Send routine update').click()
  await button('Release held (1)').waitFor()
  await page.getByRole('button', { name: /Workspace inbox/ }).click()
  await page.getByText('Mark all read').click()
  await page.keyboard.press('Escape')
  await button('Release held (1)').click()
  await page.getByRole('button', { name: /Workspace inbox/ }).click()
  await page.getByRole('button', { name: /Newsletter #4,092 arrived/ }).waitFor()
  assert.equal(await page.getByRole('button', { name: /Newsletter #4,092 arrived/ }).count(), 1)
})
test('F-09 A disabled day cannot be silently accepted by typing', async (t) => {
  const { page, read } = await mount(t, () =>
    draw('DatePicker', {
      label: 'Date',
      typed: true,
      value: new Date(2026, 1, 1),
      disabledDates: (d) => d.getDate() === 2,
      onChange: (d) => events.push(d?.getDate()),
    }),
  )
  await page.getByRole('spinbutton', { name: 'Day' }).press('ArrowUp')
  await settle(page)
  assert.ok(!(await read()).includes(2) || (await page.locator('[aria-invalid=true]').count()) > 0)
})
test('F-14 The package choice applies to the page with storage blocked', async (t) => {
  const { page } = await mount(t, () => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('blocked')
      },
    })
    draw('PackageCommand', { command: 'npx shadcn@latest add test' })
  })
  await page.locator('[data-manager=pnpm]').click()
  await settle(page)
  assert.equal(await page.locator('[data-manager=pnpm]').getAttribute('aria-checked'), 'true')
})
test('Sole ownership requires the phrase and pending email is distinct from deletion', async (t) => {
  const { page, button, read } = await mount(t, () =>
    draw('AccountSecurity', {
      onDeleteAccount: async (ids) => {
        events.push(ids ?? null)
        return ids ? { confirmByEmail: true } : { soleOwnerOf: [{ id: 'one', name: 'Example' }] }
      },
    }),
  )
  await button('Delete account').click()
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: 'Delete account', exact: true })
    .click()
  const confirm = button('Delete account anyway')
  await confirm.waitFor()
  assert.equal(await confirm.isDisabled(), true)
  await page.getByRole('textbox').fill('delete my account')
  await confirm.click()
  await page.getByText(/Open it to finish deleting/).waitFor()
  assert.deepEqual(await read(), [null, ['one']])
})

for (const name of ['SignIn', 'LoginCentered']) {
  for (const enabled of [false, true]) {
    test(`F-10 ${name} live sign-out with handler = ${enabled}`, async (t) => {
      const { page, button, read } = await mount(t, null)
      await page.evaluate(
        ({ name: component, enabled: hasHandler }) => {
          draw(component, {
            onPasskey: async () => ({ account: { name: 'Example', email: 'example@example.org' } }),
            onSignIn: () => events.push('in'),
            onSignOut: hasHandler
              ? async () =>
                  new Promise((resolve, reject) => {
                    events.push('out')
                    window.fail = reject
                    window.succeed = resolve
                  })
              : undefined,
          })
        },
        { name, enabled },
      )
      // A live block draws neutral defaults: no sample product and no session length.
      const sample = /CapyDB|Polaris|Launch desk|Remembered for/
      const start = page.getByRole('button', { name: /Sign in with (a )?passkey/i })
      assert.equal(await page.getByText(sample).count(), 0)
      await start.click()
      await page.waitForFunction(() => events.includes('in'))
      await settle(page)
      const logout = button('Sign out')
      assert.equal(await page.getByText(sample).count(), 0)
      if (!enabled) {
        assert.equal(await logout.count(), 0)
        return
      }
      await logout.click()
      await page.waitForFunction(() => events.includes('out'))
      assert.equal(await start.count(), 0)
      await page.evaluate(() => window.fail(new Error('Cannot end session')))
      await page.getByRole('alert').filter({ hasText: 'Cannot end session' }).waitFor()
      await logout.click()
      await page.waitForFunction(() => events.length === 3)
      await page.evaluate(() => window.succeed())
      await start.waitFor()
      assert.deepEqual(await read(), ['in', 'out', 'out'])
    })
  }
}
test('F-04 A code requirement without a verifier cannot finish signup', async (t) => {
  const { page, read } = await mount(t, () =>
    draw('SignupForm', {
      onSubmit: () => ({ confirmEmail: 'code' }),
      onSignUp: () => events.push('done'),
    }),
  )
  await fill(page)
  await page.locator('form button[type=submit]').click()
  await page.getByRole('alert').filter({ hasText: 'verification is unavailable' }).waitFor()
  assert.deepEqual(await read(), [])
})
test('F-05 An empty role list disables invitations', async (t) => {
  const { page, read } = await mount(t, () =>
    draw('OrganizationMembers', {
      members: [],
      roles: [],
      onInvite: async () => events.push('invited'),
    }),
  )
  await page.locator('input[name=email]').fill('user@example.org')
  assert.ok(await page.locator('form button[type=submit]').isDisabled())
  await page.locator('form').evaluate((form) => form.requestSubmit())
  assert.deepEqual(await read(), [])
})
for (const variant of ['inline', 'popover']) {
  test(`EnergyDial ${variant} arrows select, wrap and preserve focus`, async (t) => {
    const { page } = await mount(t, null)
    await page.evaluate((mode) => draw('EnergyDial', { variant: mode, defaultValue: 50 }), variant)
    const trigger = page.getByRole('button', { name: /Cognitive energy/ })
    if (variant === 'popover') await trigger.press('Enter')
    const selected = page.getByRole('radio', { checked: true })
    const radios = page.getByRole('radio')
    await selected.waitFor()
    await selected.focus()
    for (const index of [3, 4, 0]) {
      await page.keyboard.press('ArrowRight')
      await settle(page)
      assert.ok(await radios.nth(index).isChecked())
      assert.ok(await radios.nth(index).evaluate((element) => element === document.activeElement))
    }
    if (variant === 'popover') {
      await page.keyboard.press('Escape')
      await radios.first().waitFor({ state: 'hidden' })
      assert.ok(await trigger.evaluate((element) => element === document.activeElement))
    }
  })
}
test('F-08 New deliveries preserve read state, dismissal and original context', async (t) => {
  const { page, button } = await mount(t, () => draw('CapacityWorkspace', { defaultLevel: 25 }))
  const inbox = page.getByRole('button', { name: /Workspace inbox/ })
  await button('Send routine update').click()
  await inbox.click()
  await page.getByRole('button', { name: /Newsletter #4,092 arrived/ }).click()
  await button('Mark read').click()
  await button('Close notifications').click()
  await button('Send routine update').click()
  await inbox.click()
  await page.getByRole('button', { name: /Newsletter #4,092 arrived\. / }).waitFor()
  await page.getByRole('button', { name: /Calendar invite for tomorrow/ }).click()
  await button('Dismiss').click()
  await button('Close notifications').click()
  await page.getByRole('button', { name: /Cognitive energy/ }).click()
  await page.getByRole('radio', { name: /Peak/ }).click()
  await button('Release held (1)').click()
  await inbox.click()
  await page.getByRole('button', { name: /Newsletter #4,092 arrived/ }).click()
  await page
    .getByText(/held at Low/)
    .first()
    .waitFor()
  assert.equal(await page.getByRole('button', { name: /Calendar invite for tomorrow/ }).count(), 0)
})

test('Shared email validation trims surrounding whitespace and rejects incomplete addresses', async (t) => {
  const { page } = await mount(t, null)
  const results = await page.evaluate(() =>
    [
      ' user@example.org ',
      'a+b@example.co.uk',
      'missing',
      '@example.org',
      'a@b.c',
      'a b@example.org',
    ].map(Iris.isEmail),
  )
  assert.deepEqual(results, [true, true, false, false, false, false])
})

for (const method of ['backup-code', 'totp', 'email-code', 'passkey']) {
  test(`F-02 ${method} sends its own proof format and stops after another refusal`, async (t) => {
    const { page, button, read } = await mount(t, null)
    await page.evaluate(
      (way) =>
        draw('AccountSecurity', {
          passkeys: [],
          identityWays: [way],
          onAddPasskey: async () => {
            events.push('add')
            refuse()
          },
          onSendIdentityCode: async () => events.push('send'),
          onConfirmIdentity: async (kind, value) => events.push([kind, value]),
        }),
      method,
    )
    await button('Add a passkey').click()
    const dialog = page.getByRole('dialog')
    if (method === 'email-code') await button('Email me a code').click()
    if (method === 'backup-code') await dialog.locator('[name=backup-code]').fill(' sample ')
    const usesOtp = method === 'totp' || method === 'email-code'
    await (usesOtp
      ? dialog.locator('input[inputmode=numeric]').first().pressSequentially('123456')
      : dialog.locator('button[type=submit]').click())
    await dialog.waitFor({ state: 'hidden' })
    await page.waitForFunction(() => events.filter((e) => e === 'add').length === 2)
    assert.deepEqual(await read(), [
      'add',
      ...(method === 'email-code' ? ['send'] : []),
      [method, method === 'passkey' ? '' : method === 'backup-code' ? 'sample' : '123456'],
      'add',
    ])
  })
}
test('F-03 Resume rejects bad proof and completes with the host account', async (t) => {
  const { page, read } = await mount(t, () =>
    draw('SignIn', {
      resume: { secondFactor: ['totp'] },
      onSecondFactor: async (code) => {
        events.push(code)
        if (code !== '654321') throw new Error('Rejected proof')
        return { account: { name: 'Example', email: 'host@example.org' } }
      },
      onSignIn: (account) => events.push(account.email),
    }),
  )
  const field = page.locator('input[inputmode=numeric]').first()
  await field.pressSequentially('123456')
  await page.getByText('Rejected proof', { exact: true }).first().waitFor({ state: 'attached' })
  await field.pressSequentially('654321')
  await page.waitForFunction(() => events.length === 3)
  assert.deepEqual(await read(), ['123456', '654321', 'host@example.org'])
})
test('F-08 Two updates and two synchronous releases emit one summary', async (t) => {
  const { page, button, read } = await mount(t, () => {
    const h = Iris.React.createElement
    function Send() {
      const api = Iris.useEnergyToast({ toast: (options) => events.push(options.title) })
      return h(
        'button',
        {
          onClick: () => {
            api.notify({ title: 'One' })
            api.notify({ title: 'Two' })
            api.flushDeferred()
            api.flushDeferred()
          },
        },
        'Release twice',
      )
    }
    draw('IrisEnergyProvider', { defaultLevel: 25, storageKey: false, children: h(Send) })
  })
  await button('Release twice').click()
  await settle(page)
  assert.deepEqual(await read(), ['2 held updates'])
})

test('F-07 A pending card rejects a second move until the host settles it', async (t) => {
  const { page, read } = await mount(t, () =>
    draw('KanbanBoard', {
      columns: ['a', 'b', 'c'].map((id) => ({ id, label: id })),
      items: [{ id: 'one', title: 'One', column: 'a' }],
      onMove: async ({ to }) => {
        events.push(to)
        await new Promise((resolve) => (window.release = resolve))
      },
    }),
  )
  const card = page.locator('[data-kanban-card=one]')
  await card.press('Alt+ArrowRight')
  await page.locator('[data-kanban-column=b] [aria-busy=true]').waitFor()
  await card.press('Alt+ArrowRight')
  assert.deepEqual(await read(), ['b'])
  await page.evaluate(() => window.release())
  await settle(page)
  await card.press('Alt+ArrowRight')
  assert.deepEqual(await read(), ['b', 'c'])
  await page.evaluate(() => window.release())
})
test('F-14 A failed write overrides an older readable choice on the page', async (t) => {
  const { page } = await mount(t, () => {
    Object.defineProperty(window, 'localStorage', {
      value: {
        getItem: () => 'npm',
        setItem: () => {
          throw new Error('full')
        },
      },
    })
    draw('PackageCommand', { command: 'npx shadcn@latest add test' })
  })
  await page.locator('[data-manager=bun]').click()
  await settle(page)
  assert.equal(await page.locator('[data-manager=bun]').getAttribute('aria-checked'), 'true')
})
