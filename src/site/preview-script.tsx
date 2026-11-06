'use client'

import * as React from 'react'
import { useEffect, useRef } from 'react'
import * as ReactDOM from 'react-dom'
import * as ReactDOMClient from 'react-dom/client'

import * as Iris from '@/index'

/**
 * Runs a design-system card's classic script (design-system/components/<Name>/preview.html) against
 * the live sources: the card expects React, ReactDOM and Iris on window, exactly as the
 * design-system frame provides them. Trust boundary: `code` is only ever a card committed to this
 * repository, read at build time for a statically generated page (dynamicParams = false), so it
 * carries the same trust as the app's own source. Never pass user input here.
 */
export function PreviewScript({ code }: { code: string }) {
  const ran = useRef(false)
  useEffect(() => {
    if (ran.current) return // the card mounts its own React root; run it once, also under Strict Mode
    ran.current = true
    Object.assign(window, { React, ReactDOM: { ...ReactDOM, ...ReactDOMClient }, Iris })
    // oxlint-disable-next-line typescript/no-implied-eval, typescript/no-unsafe-call -- runs the card's own preview script, read from the repo at build time, as a classic script would
    new Function(code)()
  }, [code])
  return null
}
