# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

One person: the owner of the project, who works at the supermarket and makes the store's
offer posters. They use it on both the computer (spreadsheets, batches of posters) and the
phone (single posters, quick fixes). There are no other users or roles.

## Product Purpose

Turn the week's offers into print-ready promotional posters (PDF) without assembling them
by hand in Word. Success is a correct poster on paper fast: right product name, right price,
right model, no retyping and no layout errors.

## Positioning

Built around this store's actual poster formats and workflow: the poster models it prints
(Padrão A4, Pequeno A5 with two per page, Combo "10zão", and custom models such as "Oferta da
Live"), the pre-printed sheet they go on, and offer lists pasted exactly as they arrive.

## Operating Context

- Offers arrive as loose text lists ("CAFÉ PILÃO 500G R$ 20,99"); the assistant turns them
  into rows, which can be copied into a spreadsheet or downloaded as `.xlsx`.
- Batches come in as `.xlsx` spreadsheets, up to 200 posters per request; single posters are
  typed into a form.
- Output is a PDF printed on A4 sheets. Posters print on a pre-printed yellow sheet with two
  fixed emblems at the top: the "Alerta Preço Baixo" seal (top left) and a "Validade" field
  (top right). Poster text must never land on them.
- Live-sale posters ("Oferta da Live") show the old and new price and the discount.

## Capabilities and Constraints

- Entry modes: Individuais (form), Planilhas (spreadsheet upload), Assistente (AI formatting
  with a model selector: automatic, Padrão, Combo or a custom model).
- Models: Padrão (grande A4 / pequeno A5), Combo, and custom models defined in files under
  `backend/src/templates/`; the front end builds forms and spreadsheet templates from the API.
- Generated PDFs come back in the response and are never stored on the server. Rate limits:
  5/min per IP on the assistant (Vercel Firewall rule). The server also counts 20 requests/min
  and 5/min on the assistant, but per serverless instance, so that is not a per-client limit.
- The assistant needs a Gemini API key on the server; without it, it answers 503 and the rest
  keeps working.
- Back end and front end are two Vercel projects; the back end runs as a serverless
  function, with a short cold start after idling.
- Interface language: Brazilian Portuguese. Poster typeface: Urbane Bold.
- Poster layouts are measured to match the printed sheet; poster output is not part of the UI
  redesign scope unless asked.

## Brand Commitments

Internal tool with no brand of its own: it does not carry the supermarket's name or logo.

## Evidence on Hand

- Original hand-made posters (Word exports): `C:\Users\User\Documents\Posts Ofertas\Live\`
  (`CARTAZES LIVE 08-12.pdf`).
- No testimonials, metrics or user research exist; do not invent any.

## Product Principles

1. Speed for a single operator: the fewest steps from offer to printed poster.
2. The printed poster is the real output; anything that risks a wrong price or a broken
   layout is stopped with a clear message instead of printing.
3. Accept input as it comes (pasted text, spreadsheets with columns in any order, comma or
   dot decimals) and say plainly what needs fixing.
4. Works the same on computer and phone.
