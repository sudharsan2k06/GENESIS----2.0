/* ==========================================================
   GENESIS 2.0 — Registration settings
   Edit this file (cPanel > File Manager > Edit) to change form links or fees.
   Set a formUrl to '' and its buttons show "Registration opens soon".
   ========================================================== */

window.GENESIS_CONFIG = {
  forms: {
    // KAIZEN HACK only.
    kaizen: {
      formUrl: 'https://forms.gle/2vqo7w8irhmpTNTEA',
      fee: '₹500 per team'
    },
    // SQL DONJON, AI TANZŌ and TECH SENSAI.
    participants: {
      formUrl: 'https://forms.gle/ja6No4tB8FQUuKP4A',
      fee: '₹100 per person'
    }
  },

  events: {
    kaizen: { name: 'KAIZEN HACK', form: 'kaizen' },
    sql: { name: 'SQL DONJON', form: 'participants' },
    ai: { name: 'AI TANZŌ', form: 'participants' },
    tech: { name: 'TECH SENSAI', form: 'participants' }
  }
};

const GENESIS_FORM_PATTERN = /^https:\/\/(forms\.gle|docs\.google\.com\/forms)\//;

const getGenesisForm = (eventKey) => {
  const config = window.GENESIS_CONFIG;
  const event = config.events[eventKey];
  return event ? config.forms[event.form] : null;
};

// Returns the registration link for an event, or '' when not configured.
window.getGenesisFormLink = (eventKey) => {
  const form = getGenesisForm(eventKey);
  return form && GENESIS_FORM_PATTERN.test(form.formUrl) ? form.formUrl : '';
};

window.getGenesisFee = (eventKey) => {
  const form = getGenesisForm(eventKey);
  return form ? form.fee : '';
};
