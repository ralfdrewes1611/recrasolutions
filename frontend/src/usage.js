/**
 * Usage tracking utility - best-effort logging naar /api/usage/track.
 * Stilletjes falen, blokkeert nooit de UI.
 */
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

let cachedSessionId = null;
function getSessionId() {
  if (cachedSessionId) return cachedSessionId;
  try {
    let s = localStorage.getItem('recra-session-id');
    if (!s) {
      s = `s-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      localStorage.setItem('recra-session-id', s);
    }
    cachedSessionId = s;
    return s;
  } catch (e) {
    return null;
  }
}

function getUserId() {
  try {
    const u = JSON.parse(localStorage.getItem('recra_user') || 'null');
    return u?.username || null;
  } catch {
    return null;
  }
}

/**
 * Log an event. Returns immediately (fire-and-forget).
 * @param {string} eventType - "product_selected", "wizard_step_view", ...
 * @param {object} opts - { flow, step, payload, region }
 */
export function trackEvent(eventType, opts = {}) {
  const body = {
    event_type: eventType,
    flow: opts.flow || '',
    step: opts.step || null,
    payload: opts.payload || {},
    session_id: getSessionId(),
    user_id: getUserId(),
    region: opts.region || null,
  };
  axios.post(`${API}/usage/track`, body).catch(() => {});
}

export function trackStepView(flow, step) {
  trackEvent('wizard_step_view', { flow, step });
}

export function trackProductSelected(flow, product) {
  trackEvent('product_selected', {
    flow,
    payload: {
      product_id: product.id,
      name: product.name,
      supplier: product.supplier,
      category: product.category,
      price_purchase: product.price_purchase,
    },
  });
}

export function trackPartnerClick(partnerId, partnerName, sourceFlow) {
  trackEvent('partner_click', {
    flow: sourceFlow,
    payload: { partner_id: partnerId, partner_name: partnerName },
  });
}

export function trackAiTipAccepted(flow, tipType, tipTitle) {
  trackEvent('ai_tip_accepted', {
    flow,
    payload: { tip_type: tipType, tip_title: tipTitle },
  });
}

export function trackAiTipDismissed(flow, tipType, tipTitle) {
  trackEvent('ai_tip_dismissed', {
    flow,
    payload: { tip_type: tipType, tip_title: tipTitle },
  });
}
