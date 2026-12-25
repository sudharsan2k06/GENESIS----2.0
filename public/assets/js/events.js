/* ==========================================================
   GENESIS 2.0 — Explore Events interactions
   Controls the event details popup on the Events page.
   ========================================================== */

(() => {
  // Event information displayed inside the details popup.
  const eventDetails = {
    kaizen: {
      title: 'KAIZEN HACK',
      japanese: '改善',
      description:
        'A team hackathon: pitch your idea, build a working prototype on the day and demo it live to the judges.',
      team: '3–4 members (max 20 teams)',
      schedule: '10:25 AM – 03:30 PM',
      duration: '~5 hours',
      format:
        'Round 1 Idea Pitch (3 min/team) · Build Phase until 01:45 PM code freeze · Round 3 Final Demo (4 min/team, table-to-table).',
      rules: [
        'Problem statements are released 72 hours before the event (25 January 2027).',
        'Submit your Round 1 presentation as a PDF by 09:30 AM. No laptop switching during Round 1.',
        'All coding begins at kickoff (10:25 AM). Pre-built repositories or templates lead to disqualification.',
        'Hard code freeze at 01:45 PM sharp — commit to GitHub. Be demo-ready at your desk by 02:00 PM.',
        'Bring your own laptops, chargers, extension cords and mobile hotspot. The college does not provide internet.',
        'Open-source libraries, APIs and AI coding assistants are allowed, but you must explain every part of your code.',
        'Winners are decided on combined Round 1 + Round 3 scores. Judges’ decisions are final.'
      ]
    },

    sql: {
      title: 'SQL DONJON',
      japanese: '構造',
      description:
        'A two-round SQL challenge: a speed quiz, then a detective round where you solve mystery cases with live SQL queries.',
      team: '2 members',
      schedule: '10:30 AM – 11:30 AM',
      duration: '1 hour',
      format:
        'Round 1 Speed SQL Quiz (20 MCQs, 10 min) · Top 15 teams advance · Round 2 SQL Detective (3 cases, 30 min).',
      rules: [
        'One Round 1 submission per team (Team Lead submits). Ties are broken by earliest submission time.',
        'Round 1 covers SQL basics, joins, subqueries, GROUP BY and output prediction.',
        'First team to correctly solve all 3 cases wins; otherwise ranked by cases solved, then earliest last correct answer.',
        '1 laptop per team is strongly recommended; a smartphone is allowed as backup. Bring your own mobile data.',
        'Zero AI policy — using ChatGPT, Gemini, Copilot or any AI tool means immediate disqualification.',
        'Submit all answers through the official link so timestamps are recorded. Judges’ decisions are final.'
      ]
    },

    ai: {
      title: 'AI TANZŌ',
      japanese: '生成',
      description:
        'A solo prompt-engineering challenge: clear the quiz, then use ChatGPT or Gemini to build a themed webpage on an on-the-spot topic.',
      team: 'Solo (max 50 participants)',
      schedule: '11:30 AM – 12:30 PM',
      duration: '1 hour',
      format:
        'Round 1 Prompt Engineering Quiz (20 MCQs, 10 min) · Top 30 advance · Round 2 AI-Powered Web Build (30 min).',
      rules: [
        'Round 1 ties are broken automatically by the earliest Google Form submission.',
        'Round 2: build with ChatGPT or Gemini using HTML & CSS only — no frameworks or pre-built templates.',
        'Submit a single index.html file (CSS inside a <style> tag) plus your chat share link or prompt log.',
        'Work stops at 12:25 PM; submissions close at 12:30 PM.',
        'Keep your Google/OpenAI login ready on your phone to sign in to AI tools on lab systems.',
        'Judged on design & theme, prompt quality, responsiveness and creativity. Copying or unapproved tools means disqualification.'
      ]
    },

    tech: {
      title: 'TECH SENSAI',
      japanese: '知識',
      description:
        'A visual-logic tech connections quiz with technology icons, programming concepts and emerging tech symbols — ending in a buzzer final.',
      team: '2 members',
      schedule: '12:30 PM – 01:30 PM',
      duration: '1 hour',
      format:
        'Round 1 Prelims in Hall 1 & Hall 2 (20 min) · Top 10 per hall advance · Round 2 Grand Buzzer Final (25 min).',
      rules: [
        'Both team members must actively take part throughout.',
        'One smartphone per team, only for the official buzzer/quiz app. Opening browsers, AI tools or other apps means disqualification.',
        'Final scoring: correct answer +10, wrong answer or 5-second timeout −5.',
        'Ties for winning positions are settled with sudden-death buzzer questions.',
        'Bring one charged phone with mobile data. Decisions of the judge and quizmasters are final.'
      ]
    }
  };

  const eventKeyFor = (event) =>
    Object.keys(eventDetails).find((key) => eventDetails[key] === event);

  const modal = document.getElementById('event-modal');
  if (!modal) return;

  const modalTitle = document.getElementById('modal-title');
  const modalJapanese = document.getElementById('modal-jp');
  const modalDescription = document.getElementById('modal-description');
  const modalFacts = document.getElementById('modal-facts');
  const modalRules = document.getElementById('modal-rules');
  const modalNote = document.getElementById('modal-note');
  const registerButton = document.getElementById('modal-register');
  let previousFocus = null;

  // Build the fact list from the selected event.
  const renderFacts = (event) => {
    const facts = [
      ['TEAM SIZE', event.team],
      ['SCHEDULE', event.schedule],
      ['DURATION', event.duration],
      ['FEE', window.getGenesisFee ? window.getGenesisFee(eventKeyFor(event)) : ''],
      ['FORMAT', event.format]
    ];

    modalFacts.replaceChildren();

    facts.forEach(([label, value]) => {
      const item = document.createElement('div');
      const heading = document.createElement('small');
      const detail = document.createElement('b');

      heading.textContent = label;
      detail.textContent = value;
      item.append(heading, detail);
      modalFacts.appendChild(item);
    });
  };

  // Build the rules list safely using text nodes.
  const renderRules = (event) => {
    modalRules.replaceChildren();

    event.rules.forEach((rule) => {
      const listItem = document.createElement('li');
      listItem.textContent = rule;
      modalRules.appendChild(listItem);
    });
  };

  const openEventModal = (eventKey) => {
    const event = eventDetails[eventKey];
    if (!event) return;

    previousFocus = document.activeElement;
    modalTitle.textContent = event.title;
    modalJapanese.textContent = event.japanese;
    modalDescription.textContent = event.description;
    modalNote.textContent = 'Full details are in the official rulebook. Follow coordinator instructions on the day.';

    renderFacts(event);
    renderRules(event);

    if (window.applyGenesisFormLink) {
      window.applyGenesisFormLink(registerButton, eventKey);
    }

    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    modal.querySelector('.modal__close').focus();
  };

  const closeEventModal = () => {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';

    if (previousFocus) {
      previousFocus.focus();
    }
  };

  document.querySelectorAll('.event-open').forEach((button) => {
    button.addEventListener('click', () => {
      openEventModal(button.dataset.event);
    });
  });

  modal.querySelectorAll('[data-close]').forEach((element) => {
    element.addEventListener('click', closeEventModal);
  });

  document.addEventListener('keydown', (event) => {
    if (!modal.classList.contains('is-open')) return;

    if (event.key === 'Escape') {
      closeEventModal();
      return;
    }

    // Keep keyboard focus inside the open popup.
    if (event.key === 'Tab') {
      const focusable = [
        ...modal.querySelectorAll('button, a[href], [tabindex]:not([tabindex="-1"])')
      ];
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });
})();
