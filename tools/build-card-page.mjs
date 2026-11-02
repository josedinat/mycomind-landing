#!/usr/bin/env node
/**
 * build-card-page.mjs — writes card.html, the landing for the QR codes on the
 * business card (/card) and the postcard (/postcard, rewritten to it in
 * vercel.json so analytics keeps the two apart).
 *
 *   node tools/build-card-page.mjs && node tools/sync-chrome.mjs
 *
 * Whoever lands here just scanned a printed piece on a phone and does not know
 * the product yet. First a hero that says in one screen what My-CoMind is
 * (audit feedback: "it's not clear what the product does"). Then two stages,
 * kept visibly apart: (1) choose your kind of
 * work on the brain; (2) one panel shows that profile — the one-minute intro,
 * the examples and its call to action — swapped in place, no trip to another
 * page. Content per role comes from roles-data.mjs (the
 * same as /for/<role>); "Everyone" is the general version below.
 * Copy rules are the role pages' rules: the screen explains, the text labels.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { ROLES } from './roles-data.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const GENERAL = {
  slug: 'all', icon: 'fa-users', name: ['Everyone', 'Todos'],
  h1: ['Walk into every conversation <span class="grad">knowing where you left off.</span>', 'Chegue em cada conversa <span class="grad">sabendo onde parou.</span>'],
  sub: ['After a meeting, say or type what happened. Before the next one, just ask.', 'Depois da reunião, fale ou escreva o que aconteceu. Antes da próxima, é só perguntar.'],
  hero: ['/features/images/workspace.jpg', 2880, 1800, 'A project page: where it stands, its current focus, the next step, and an answer with its sources'],
  steps: [
    { t: ['Say it once', 'Fale uma vez só'], d: ['Two minutes after the conversation — by voice, text or recording.', 'Dois minutos depois da conversa — por voz, texto ou gravação.'], img: ['sales-capture.jpg', 780, 1688, 'A visit note typed on the phone'], phone: true },
    { t: ['It finds its place', 'Ela encontra o seu lugar'], d: ['Each note joins the client, project or person it belongs to. No folders.', 'Cada nota entra no cliente, projeto ou pessoa a que pertence. Sem pastas.'], img: ['mentors-workspace.jpg', 1400, 672, 'One startup’s page: where things stand, written from the mentor’s notes'] },
    { t: ['Ask before you walk in', 'Pergunte antes de entrar'], d: ['The answer comes from your own notes, with the date of each one.', 'A resposta vem das suas próprias notas, com a data de cada uma.'], img: ['founders-ask.jpg', 756, 1240, 'A question and its answer, citing the notes it came from'], tall: true },
  ],
  cta: ['Try it with your next conversation.', 'Teste na sua próxima conversa.'],
}
const VARIANTS = [GENERAL, ...ROLES]

// Where each role sits on the brain (same drawing as /for and the home page):
// dot centre in the 1000×430 viewBox, and the side its label hangs on.
const SPOTS = {
  'mentors': [403, 115, 'l'], 'project-managers': [328, 215, 'l'], 'hr': [434, 315, 'l'],
  'founders': [611, 115, 'r'], 'sales': [658, 215, 'r'], 'therapists-coaches': [619, 315, 'r'],
}
for (const r of ROLES) if (!SPOTS[r.slug]) throw new Error(`no brain spot for ${r.slug}`)

// The brain picker. Every shortcut is a real link to /for/<role>, so without
// JavaScript it still works; the script turns the click into an in-place swap.
function brain() {
  const nodes = ROLES.map(r => { const [x, y] = SPOTS[r.slug]; return `          <a href="/for/${r.slug}" class="node" data-pick="${r.slug}" aria-label="${r.name[0]}"><circle class="halo" cx="${x}" cy="${y}" r="16" fill="#fff" opacity=".25"/><circle class="dot" cx="${x}" cy="${y}" r="9" fill="#fff"/></a>` }).join('\n')
  const lines = ROLES.map(r => { const [x, y, side] = SPOTS[r.slug]; return `<path d="M${x} ${y} H${side === 'l' ? 265 : 735}"/>` }).join('')
  // left/top = the end of each dashed line, as % of the drawing
  const pins = ROLES.map(r => { const [, y, side] = SPOTS[r.slug]; return `        <a class="pin ${side}" style="left:${side === 'l' ? 26.5 : 73.5}%;top:${(y / 430 * 100).toFixed(1)}%" href="/for/${r.slug}" data-pick="${r.slug}"><i class="fas ${r.icon}"></i>${L(r.name)}</a>` }).join('\n')
  return `      <div class="brain" id="brain">
        <svg viewBox="0 0 1000 430" role="img" aria-labelledby="brain-title">
          <title id="brain-title">The My-CoMind brain, with one point for each line of work</title>
          <defs><filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="26"/></filter></defs>
          <ellipse cx="500" cy="215" rx="215" ry="175" fill="#59B39A" opacity=".18" filter="url(#soft)"/>
          <g class="lines" stroke="#9FB3C8" stroke-width="1.5" stroke-dasharray="4 5" fill="none">${lines}</g>
          <image href="/assets/brain-logo.webp" x="281" y="15" width="438" height="400"/>
${nodes}
        </svg>
${pins}
      </div>
      <div class="brain-chips" role="navigation" aria-label="My-CoMind by line of work">
${ROLES.map(r => `        <a href="/for/${r.slug}" data-pick="${r.slug}"><i class="fas ${r.icon}"></i>${L(r.name)}</a>`).join('\n')}
      </div>
      <div class="pick-all"><button type="button" data-pick="all"><i class="fas ${GENERAL.icon}"></i>${L(['Everyone', 'Todos'])}</button></div>`
}

const L = ([en, pt]) => `<span data-l="en">${en}</span><span data-l="pt">${pt}</span>`
const src = f => f.startsWith('/') ? f : `/for/images/${f}`
// Only "Everyone" is visible without JavaScript; the script reveals the rest.
const hide = v => v.slug === GENERAL.slug ? '' : ' hidden'
const forWho = v => v.eyebrow || ['For everyone', 'Para todos']
const START = L(['Get Started Free', 'Comece grátis'])

// One example = one problem of that line of work and the screen that solves it.
function example(s, i) {
  const n = i + 1
  return `
          <article class="ex${n % 2 === 0 ? ' flip' : ''}">
            <div class="ex-text">
              <span class="ex-num">${n}</span>
              <h3>${L(s.t)}</h3>
              ${s.d ? `<p>${L(s.d)}</p>` : ''}${s.ask ? `<div class="ask">${L(s.ask)}</div>` : ''}
            </div>
            <figure class="ex-shot${s.phone || s.tall ? ' narrow' : ''}"><img src="${src(s.img[0])}" width="${s.img[1]}" height="${s.img[2]}" alt="${s.img[3]}" loading="lazy"></figure>
          </article>`
}

// Everything that belongs to one line of work lives in ONE profile block:
// who it is for, the one-minute intro, the examples and its own call to action.
function profile(v) {
  return `
        <div class="profile" data-v="${v.slug}"${hide(v)}>
          <div class="profile-head">
            <span class="stage-n" aria-hidden="true">2</span>
            <div class="profile-who">
              <span class="card-kicker"><img src="/assets/brain-logo.webp" alt="" width="558" height="509">${L(['My-CoMind <b>in one minute</b>', 'My-CoMind <b>em um minuto</b>'])}</span>
              <span class="who-pill"><i class="fas ${v.icon}"></i>${L(forWho(v))}</span>
            </div>
            <a href="#pick" class="change"><i class="fas fa-arrow-up"></i>${L(['Change', 'Trocar'])}</a>
          </div>
          <div class="profile-intro">
            <div>
              <h1>${L(v.h1)}</h1>
              <p class="sub">${L(v.sub)}</p>
              <a href="https://app.my-comind.com/" class="btn btn-solid" target="_blank" rel="noopener">${START} <i class="fas fa-arrow-right"></i></a>
              <p class="fine">${L(['Free plan · No credit card', 'Plano gratuito · Sem cartão'])}</p>
            </div>
            <figure class="ex-shot${v.heroPhone ? ' narrow' : ''}"><img src="${src(v.hero[0])}" width="${v.hero[1]}" height="${v.hero[2]}" alt="${v.hero[3]}"${v.slug === GENERAL.slug ? '' : ' loading="lazy"'}></figure>
          </div>
          <h2 class="ex-title">${L(['How it works', 'Como funciona'])}</h2>
          <div class="ex-list">${v.steps.map(example).join('')}
          </div>
          <div class="profile-foot">
            <h3>${L(v.cta)}</h3>
            <a href="https://app.my-comind.com/" class="btn btn-solid" target="_blank" rel="noopener">${START} <i class="fas fa-arrow-right"></i></a>
          </div>
        </div>`
}

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>My-CoMind in One Minute</title>
  <meta name="description" content="Walk into every conversation knowing where you left off. Free plan, no credit card.">
  <meta name="author" content="MY-COMIND INC.">
  <!-- Generated by tools/build-card-page.mjs — edit there, not this file.
       noindex: it repeats the home and /for pages in short form and must not compete with them. -->
  <meta name="robots" content="noindex, follow">
  <link rel="canonical" href="https://www.my-comind.com/">
  <meta property="og:title" content="My-CoMind in One Minute">
  <meta property="og:description" content="Walk into every conversation knowing where you left off.">
  <meta property="og:image" content="https://www.my-comind.com/og-image.png">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="My-CoMind">

  <script>
    (function () {
      var q = new URLSearchParams(location.search).get('lang');
      var saved = null; try { saved = localStorage.getItem('mcm_site_lang'); } catch (e) {}
      var lang = (q === 'pt' || q === 'en') ? q : (saved || ((navigator.language || '').toLowerCase().indexOf('pt') === 0 ? 'pt' : 'en'));
      if (lang === 'pt') { document.documentElement.classList.add('pt'); document.documentElement.lang = 'pt-BR'; }
    })();
  </script>

  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect fill='%230066CC' rx='20' width='100' height='100'/><text x='50' y='70' font-size='50' text-anchor='middle' fill='white' font-family='Arial'>M</text></svg>">
  <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&family=Inter:wght@300;400;500;600&display=swap" rel="stylesheet">
  <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" rel="stylesheet">
  <link rel="stylesheet" href="/assets/roles.css">
  <link rel="stylesheet" href="/assets/brain.css">
  <link rel="stylesheet" href="/assets/site-chrome.css">
  <style>
    [data-v][hidden] { display: none !important; }

    /* ---- hero: what My-CoMind is, in one screen ---- */
    .intro { background: linear-gradient(160deg, #f0f6ff 0%, var(--white) 65%); padding: 28px 0 56px; }
    .intro-top { display: flex; justify-content: flex-end; margin-bottom: 8px; }
    /* text only, centred: the product screens come right after, per line of work */
    .intro-body { max-width: 860px; margin: 0 auto; text-align: center; }
    /* same voice as the "in one minute" kicker below: real logo, site font, no caps */
    .intro-kicker { display: inline-flex; align-items: center; gap: 10px; font: 600 16px 'Poppins', sans-serif; color: var(--charcoal); margin-bottom: 14px; }
    .intro-kicker img { height: 26px; width: auto; }
    .intro h1 { font-family: 'Poppins', sans-serif; font-size: clamp(34px, 5vw, 56px); font-weight: 800; line-height: 1.08; letter-spacing: -1.4px; margin-bottom: 16px; }
    .intro .sub { font-size: 18.5px; color: var(--text-muted); line-height: 1.65; max-width: 34em; margin: 0 auto; }
    .intro .btns { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; margin-top: 28px; }
    .what { list-style: none; display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-top: 34px; }
    .what li { background: #fff; border: 1px solid var(--gray-light); border-radius: 16px; padding: 18px 20px; text-align: left; }
    .what i { color: var(--blue); font-size: 16px; }
    .what strong { display: block; font: 700 16px 'Poppins', sans-serif; color: var(--charcoal); margin: 8px 0 4px; }
    .what li > span { font-size: 14.5px; color: var(--text-muted); line-height: 1.55; }

    /* ---- stage 1: choose your kind of work ---- */
    .pick-stage { background: var(--white); border-top: 1px solid var(--gray-light); padding: 48px 0 64px; scroll-margin-top: var(--mc-header-h, 68px); }
    .stage-head { text-align: center; margin-top: 4px; }
    .stage-n { display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 30px; border-radius: 50%; background: var(--charcoal); color: #fff; font: 700 14px 'Poppins', sans-serif; flex-shrink: 0; }
    .stage-head h2 { font-family: 'Poppins', sans-serif; font-size: clamp(24px, 3.2vw, 34px); font-weight: 800; line-height: 1.2; margin-top: 12px; }
    .stage-head p { color: var(--text-muted); font-size: 16.5px; margin-top: 6px; }
    .brain { max-width: 720px; margin-top: 10px; }
    /* Once a line of work is chosen it stands out and the rest step back. */
    .brain.picked .pin:not(.on), .brain.picked .node:not(.on) { opacity: .45; }
    .brain.picked .pin:not(.on):hover { opacity: 1; }
    .brain .node.on circle.halo { r: 24; opacity: .7; }
    .pin.on, .brain-chips a.on { background: var(--blue); border-color: var(--blue); color: #fff; box-shadow: 0 10px 26px rgba(0,102,204,.28); }
    .pin.on i, .brain-chips a.on i { color: #fff; }
    .pick-all { display: flex; justify-content: center; margin-top: 16px; }
    .pick-all button { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 18px; border: 1px solid var(--gray-light); border-radius: 50px; background: #fff; color: var(--charcoal); font: 600 14px 'Inter', sans-serif; cursor: pointer; }
    .pick-all button i { color: var(--blue); }
    .pick-all button:hover { border-color: var(--blue); color: var(--blue); }
    .pick-all button[aria-pressed="true"] { background: var(--blue); border-color: var(--blue); color: #fff; }
    .pick-all button[aria-pressed="true"] i { color: #fff; }

    /* ---- stage 2: the chosen profile, in one panel ---- */
    .show-stage { background: var(--gray); padding: 0 0 72px; }
    .panel { position: relative; top: -28px; background: #fff; border: 1px solid var(--gray-light); border-radius: 28px; box-shadow: 0 24px 60px rgba(26,31,54,.08); }
    /* the notch points back up at the brain: this panel answers that choice */
    .panel::before { content: ''; position: absolute; top: -11px; left: 50%; width: 20px; height: 20px; background: #fff; border-left: 1px solid var(--gray-light); border-top: 1px solid var(--gray-light); transform: translateX(-50%) rotate(45deg); }
    .profile { padding: 30px 44px 40px; scroll-margin-top: calc(var(--mc-header-h, 68px) + 12px); }
    .profile-head { display: flex; align-items: center; gap: 14px; padding-bottom: 22px; border-bottom: 1px solid var(--gray-light); }
    .profile-who { display: flex; align-items: center; flex-wrap: wrap; gap: 10px 14px; flex: 1; min-width: 0; }
    .card-kicker { display: inline-flex; align-items: center; gap: 9px; font: 600 16px 'Poppins', sans-serif; color: var(--charcoal); }
    .card-kicker img { height: 28px; width: auto; }
    .card-kicker b { font-weight: 600; color: var(--text-muted); }
    .who-pill { display: inline-flex; align-items: center; gap: 8px; min-height: 36px; padding: 0 14px; border-radius: 50px; background: rgba(0,102,204,.08); color: var(--blue); font: 700 14px 'Inter', sans-serif; }
    .change { display: inline-flex; align-items: center; gap: 7px; min-height: 44px; padding: 0 6px; color: var(--text-muted); font-size: 14px; font-weight: 600; text-decoration: none; white-space: nowrap; }
    .change:hover { color: var(--blue); }
    .change i { font-size: 12px; }
    .profile-intro { display: grid; grid-template-columns: 1fr 1.05fr; gap: 44px; align-items: center; padding: 34px 0 40px; }
    .profile-intro h1 { font-family: 'Poppins', sans-serif; font-size: clamp(30px, 4vw, 46px); font-weight: 800; line-height: 1.12; letter-spacing: -1px; margin-bottom: 14px; }
    .profile-intro .sub { font-size: 18px; color: var(--text-muted); line-height: 1.65; margin-bottom: 24px; }
    .profile-intro .fine { margin-top: 12px; font-size: 14px; color: var(--text-muted); }
    .ex-shot { margin: 0; }
    .ex-shot img { width: 100%; height: auto; display: block; border-radius: 16px; border: 1px solid var(--gray-light); box-shadow: 0 18px 44px rgba(26,31,54,.10); background: #fff; }
    /* Phone captures are tall: show their top, so a step never towers over its text. */
    .ex-shot.narrow { max-width: 300px; justify-self: center; }
    .ex-shot.narrow img { max-height: 380px; object-fit: cover; object-position: top; border-radius: 22px; }
    .ex-title { font-family: 'Poppins', sans-serif; font-size: 22px; font-weight: 800; padding-top: 30px; border-top: 1px solid var(--gray-light); }
    .ex-list { display: grid; gap: 16px; margin-top: 18px; }
    .ex { display: grid; grid-template-columns: 1fr 1.1fr; gap: 40px; align-items: center; background: var(--gray); border-radius: 20px; padding: 28px 32px; }
    .ex.flip .ex-text { order: 2; }
    .ex-num { display: inline-flex; align-items: center; justify-content: center; width: 34px; height: 34px; border-radius: 50%; background: var(--blue); color: #fff; font: 700 15px 'Poppins', sans-serif; margin-bottom: 14px; }
    .ex h3 { font-family: 'Poppins', sans-serif; font-size: clamp(20px, 2.3vw, 26px); font-weight: 700; line-height: 1.3; margin-bottom: 8px; }
    .ex p { font-size: 16.5px; color: var(--text-muted); line-height: 1.65; }
    .ex .ask { margin-top: 14px; background: #fff; border-left: 4px solid var(--green); border-radius: 10px; padding: 12px 16px; font-size: 15px; font-weight: 600; }
    .profile-foot { display: flex; align-items: center; justify-content: space-between; gap: 18px; flex-wrap: wrap; margin-top: 32px; padding-top: 28px; border-top: 1px solid var(--gray-light); }
    .profile-foot h3 { font-family: 'Poppins', sans-serif; font-size: clamp(19px, 2.2vw, 24px); font-weight: 700; }

    /* ---- after the profile: who we are ---- */
    .card-quote { max-width: 760px; margin: 0 auto; background: var(--gray); border-radius: 22px; border-top: 4px solid var(--green); padding: 32px 34px; text-align: center; }
    .card-quote p { font-family: 'Poppins', sans-serif; font-size: clamp(20px, 2.6vw, 26px); font-weight: 700; line-height: 1.4; }
    .card-quote .who { display: block; margin-top: 14px; font-size: 14.5px; color: var(--text-muted); }
    .card-contact { margin-top: 28px; display: flex; flex-wrap: wrap; gap: 12px; }

    @media (max-width: 980px) {
      .profile-intro, .ex { grid-template-columns: 1fr; gap: 24px; }
      .ex.flip .ex-text { order: 0; }
    }
    @media (max-width: 640px) {
      .intro { padding: 20px 0 40px; }
      .intro-body { text-align: left; }
      .what { grid-template-columns: 1fr; gap: 10px; margin-top: 26px; }
      .what li { display: grid; grid-template-columns: 22px 1fr; column-gap: 12px; padding: 12px 14px; }
      .what li > span { font-size: 14px; }
      .intro-kicker { font-size: 15px; }
      .what i { grid-row: span 2; margin-top: 4px; }
      .what strong { margin: 0 0 2px; }
      .intro .btns .btn { width: 100%; }
      .pick-stage { padding: 36px 0 52px; }
      .profile { padding: 22px 18px 28px; }
      /* phone: number + kicker on the first line; the profile pill and "Change" below */
      .profile-head { flex-wrap: wrap; gap: 10px; }
      .profile-head .stage-n { width: 26px; height: 26px; font-size: 13px; }
      .profile-who { display: contents; }
      .card-kicker { font-size: 14.5px; white-space: nowrap; flex: 1 1 70%; }
      .card-kicker img { height: 22px; }
      .who-pill { order: 3; flex: 1; }
      .change { order: 4; }
      .ex-shot.narrow img { max-height: 340px; }
      .profile-intro { padding: 24px 0 28px; }
      .profile-intro .btn { width: 100%; }
      .ex { padding: 22px 18px; }
      .profile-foot .btn { width: 100%; }
      .card-quote { padding: 26px 20px; }
    }
  </style>
</head>
<body>

<!-- SITE-HEADER:START (generated by tools/sync-chrome.mjs — edit partials/header.html) -->
<!-- SITE-HEADER:END -->

  <!-- HERO — what it is, before anything else. Approved home line (2026-10-26);
       Capture / Connect / Prepare are the postcard's three words, so print and page agree. -->
  <header class="intro">
    <div class="container">
      <div class="intro-top">
        <div class="lang-switch" role="group" aria-label="Language / Idioma"><button type="button" data-set="en">English</button><button type="button" data-set="pt">Português</button></div>
      </div>
      <div class="intro-body">
          <div class="intro-kicker"><img src="/assets/brain-logo.webp" alt="" width="558" height="509">${L(['AI memory for your conversations', 'Memória com IA para as suas conversas'])}</div>
          <h1>${L(['Never lose the thread <span class="grad">of your thinking.</span>', 'Nunca perca o fio <span class="grad">do seu pensamento.</span>'])}</h1>
          <p class="sub">${L(['Your conversations, decisions and promises — remembered, connected, and ready when you need them.', 'Suas conversas, decisões e promessas — lembradas, conectadas e prontas quando você precisar.'])}</p>
          <!-- what it does, in the postcard's three words -->
          <ul class="what">
            <li><i class="fas fa-microphone"></i><strong>${L(['Capture', 'Registre'])}</strong><span>${L(['Record, type or say it after a conversation.', 'Grave, escreva ou fale depois de uma conversa.'])}</span></li>
            <li><i class="fas fa-diagram-project"></i><strong>${L(['Connect', 'Conecte'])}</strong><span>${L(['It joins the client, project or person it belongs to.', 'Ela entra no cliente, projeto ou pessoa certa.'])}</span></li>
            <li><i class="fas fa-compass"></i><strong>${L(['Prepare', 'Prepare-se'])}</strong><span>${L(['Before the next one, see what changed and what is open.', 'Antes da próxima, veja o que mudou e o que está aberto.'])}</span></li>
          </ul>
          <div class="btns">
            <a href="https://app.my-comind.com/" class="btn btn-solid" target="_blank" rel="noopener">${START} <i class="fas fa-arrow-right"></i></a>
            <a href="#pick" class="btn btn-ghost to-pick">${L(['See it for your work', 'Veja no seu trabalho'])} <i class="fas fa-arrow-down"></i></a>
          </div>
      </div>
    </div>
  </header>

  <!-- STAGE 1 — choose. Nothing else competes with the brain here. -->
  <section class="pick-stage" id="pick">
    <div class="container">
      <div class="stage-head">
        <span class="stage-n" aria-hidden="true">1</span>
        <h2>${L(['See it for your kind of work', 'Veja no seu tipo de trabalho'])}</h2>
        <p>${L(['Pick yours — the page below changes to show it.', 'Escolha a sua — a página abaixo muda para mostrar.'])}</p>
      </div>
${brain()}
    </div>
  </section>

  <!-- STAGE 2 — the chosen profile: intro, examples and its call to action, in one panel. -->
  <section class="show-stage" id="how">
    <div class="container">
      <div class="panel">${VARIANTS.map(profile).join('')}
      </div>
    </div>
  </section>

  <section class="band">
    <div class="container">
      <!-- Verbatim user words. PT is her original; EN is the translation used on the home page. -->
      <figure class="card-quote">
        <p>${L(['“It has made my professional routine much easier.”', '“A ferramenta facilitou muito a minha rotina profissional.”'])}</p>
        <span class="who"><strong>Marcela</strong> · ${L(['Clinical Psychologist', 'Psicóloga clínica'])}</span>
      </figure>
    </div>
  </section>

  <section class="band alt">
    <div class="container">
      <div class="band-head">
        <h2>${L(['Who we are', 'Quem somos'])}</h2>
        <p class="lead">${L(['A small team in Kitchener-Waterloo, Ontario — MY-COMIND INC.', 'Um time pequeno em Kitchener-Waterloo, Ontário — MY-COMIND INC.'])}</p>
      </div>
      <!-- Every fact must match /privacy and /release-notes. -->
      <div class="nots">
        <div class="not"><i class="fas fa-location-dot"></i><div><h4>${L(['Stored in Canada', 'Guardado no Canadá'])}</h4><p>${L(['Your data lives in Toronto.', 'Seus dados ficam em Toronto.'])}</p></div></div>
        <div class="not"><i class="fas fa-lock"></i><div><h4>${L(['Private by default', 'Privado por padrão'])}</h4><p>${L(['Nothing is shared unless you share it.', 'Nada é compartilhado sem você querer.'])}</p></div></div>
        <div class="not"><i class="fas fa-user-shield"></i><div><h4>${L(['Never trains AI', 'Não treina IA'])}</h4><p>${L(['Your content serves only you.', 'Seu conteúdo serve só a você.'])}</p></div></div>
        <div class="not"><i class="fas fa-rocket"></i><div><h4>${L(['Live and improving', 'No ar e evoluindo'])}</h4><p><a href="/release-notes" style="color:var(--blue)">${L(['5 releases since August', '5 versões desde agosto'])}</a></p></div></div>
      </div>
      <div class="card-contact">
        <a href="mailto:contact@my-comind.com" class="btn btn-ghost"><i class="fas fa-envelope"></i> contact@my-comind.com</a>
        <a href="/pricing" class="btn btn-ghost">${L(['Running a program or a team? See seats', 'Tem um programa ou um time? Veja os assentos'])}</a>
      </div>
    </div>
  </section>

  <section class="cta">
    <h2>${L(GENERAL.cta)}</h2>
    <p>${L(['Free plan, no credit card.', 'Plano gratuito, sem cartão.'])}</p>
    <a href="https://app.my-comind.com/" class="btn btn-white" target="_blank" rel="noopener">${START} <i class="fas fa-arrow-right"></i></a>
  </section>

<!-- SITE-FOOTER:START (generated by tools/sync-chrome.mjs — edit partials/footer.html) -->
<!-- SITE-FOOTER:END -->

  <script>
    document.querySelectorAll('.lang-switch [data-set]').forEach(function (b) {
      b.addEventListener('click', function () {
        var pt = b.getAttribute('data-set') === 'pt';
        document.documentElement.classList.toggle('pt', pt);
        document.documentElement.lang = pt ? 'pt-BR' : 'en';
        try { localStorage.setItem('mcm_site_lang', pt ? 'pt' : 'en'); } catch (e) {}
      });
    });

    // Role picker (the brain, its labels, the phone chips and "Everyone"): swaps
    // the profile panel in place instead of following the /for link. The choice
    // goes in the URL hash (/card#sales) so a shared link opens on it.
    var picks = document.querySelectorAll('[data-pick]');
    var brainEl = document.getElementById('brain');
    function pick(slug, fromClick) {
      if (slug !== 'all' && !document.querySelector('[data-v="' + slug + '"]')) slug = 'all';
      document.querySelectorAll('[data-v]').forEach(function (el) { el.hidden = el.getAttribute('data-v') !== slug; });
      picks.forEach(function (el) {
        var on = el.getAttribute('data-pick') === slug;
        el.classList.toggle('on', on);
        if (el.tagName === 'BUTTON') el.setAttribute('aria-pressed', on ? 'true' : 'false');
        else if (on) el.setAttribute('aria-current', 'true'); else el.removeAttribute('aria-current');
      });
      if (brainEl) brainEl.classList.toggle('picked', slug !== 'all');
      history.replaceState(null, '', location.pathname + location.search + (slug === 'all' ? '' : '#' + slug));
      // If the chosen profile starts below most of the screen, take the visitor to it.
      var shown = document.querySelector('.profile[data-v="' + slug + '"]');
      if (fromClick && shown && shown.getBoundingClientRect().top > window.innerHeight * 0.7) shown.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    picks.forEach(function (el) {
      el.addEventListener('click', function (e) { e.preventDefault(); pick(el.getAttribute('data-pick'), true); });
    });
    document.querySelectorAll('.change, .to-pick').forEach(function (a) {
      a.addEventListener('click', function (e) { e.preventDefault(); document.getElementById('pick').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    });
    pick(location.hash && location.hash !== '#pick' ? location.hash.slice(1) : 'all', false);
  </script>
  <script defer src="/_vercel/insights/script.js"></script>
  <script src="/assets/site-chrome.js" defer></script>
</body>
</html>
`

for (const v of VARIANTS) {
  for (const f of [v.hero, ...v.steps.map(s => s.img)]) {
    if (!fs.existsSync(path.join(ROOT, src(f[0])))) throw new Error(`${v.slug}: missing ${src(f[0])}`)
  }
}
fs.writeFileSync(path.join(ROOT, 'card.html'), html)
console.log('wrote card.html,', VARIANTS.length, 'variants')
