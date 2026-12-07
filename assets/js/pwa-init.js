/**
 * pwa-init.js
 * Smart Governance (GOOD GOV) — Mobile PWA Install & Platform Guide Controller
 * - Picks up early beforeinstallprompt captured in <head> (never misses the event)
 * - Supports 1-tap native PWA installation on Android Chrome / Edge / Samsung Internet
 * - Displays guided installation steps for iOS (Safari / Add to Home Screen) and fallback browsers
 * - Enhances standalone mobile app navigation
 */

(function () {
    'use strict';

    let deferredPrompt = window.__deferredPwaPrompt || null;

    // ---- Platform & Environment Detection ----
    function getEnv() {
        const ua = navigator.userAgent || navigator.vendor || window.opera || '';
        const isIOS = /iPad|iPhone|iPod/.test(ua) ||
            (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
        const isAndroid = /Android/i.test(ua);
        const isStandalone = window.matchMedia('(display-mode: standalone)').matches ||
            window.navigator.standalone === true ||
            document.referrer.includes('android-app://');
        const isLine = /Line\//i.test(ua);
        const isFacebook = /FBAN|FBAV/i.test(ua);
        const isInstagram = /Instagram/i.test(ua);
        const isInAppBrowser = isLine || isFacebook || isInstagram;
        const isChromeIOS = isIOS && /CriOS/i.test(ua);
        const isSafari = isIOS && /Safari/i.test(ua) && !/CriOS|FxiOS|OPiOS|EdgiOS/i.test(ua) && !isInAppBrowser;
        const isSecureContext = window.isSecureContext || location.hostname === 'localhost' || location.hostname === '127.0.0.1';

        return {
            isIOS,
            isAndroid,
            isMobile: isIOS || isAndroid,
            isStandalone,
            isLine,
            isInAppBrowser,
            isChromeIOS,
            isSafari,
            isSecureContext
        };
    }

    // ---- Register Service Worker Immediately ----
    function registerServiceWorker() {
        if (!('serviceWorker' in navigator)) return;
        navigator.serviceWorker.register('./sw.js', { scope: './' })
            .then(function (reg) {
                console.log('[PWA] Service Worker active:', reg.scope);
            })
            .catch(function (err) {
                console.warn('[PWA] Service Worker registration failed:', err);
            });
    }

    // ---- Sync Native Install Prompt (from early <head> listener or late event) ----
    function onPromptCaptured(e) {
        if (e) {
            e.preventDefault();
            deferredPrompt = e;
            window.__deferredPwaPrompt = e;
        } else if (window.__deferredPwaPrompt) {
            deferredPrompt = window.__deferredPwaPrompt;
        }
        console.log('[PWA] Native install prompt ready');
        updateInstallUI();
    }

    window.addEventListener('beforeinstallprompt', onPromptCaptured);
    window.addEventListener('pwa-prompt-ready', function () {
        onPromptCaptured(null);
    });

    window.addEventListener('appinstalled', function () {
        deferredPrompt = null;
        window.__deferredPwaPrompt = null;
        console.log('[PWA] Application installed to home screen');
        updateInstallUI(true);
        showToastMessage('ติดตั้งแอป GOOD GOV ลงหน้าจอมือถือเรียบร้อยแล้ว!', 'success');
    });

    // ---- Lightweight Toast Notification ----
    function showToastMessage(message, type) {
        const existing = document.getElementById('pwaStatusToast');
        if (existing) existing.remove();

        const bgColor = type === 'success'
            ? 'linear-gradient(135deg, #059669, #10b981)'
            : 'linear-gradient(135deg, #1d4ed8, #2563eb)';

        const toast = document.createElement('div');
        toast.id = 'pwaStatusToast';
        toast.style.cssText = [
            'position: fixed',
            'bottom: calc(20px + env(safe-area-inset-bottom, 0px))',
            'left: 50%',
            'transform: translateX(-50%)',
            'z-index: 10050',
            'background: ' + bgColor,
            'color: #fff',
            'padding: 0.75rem 1.25rem',
            'border-radius: 14px',
            'font-size: 0.85rem',
            'font-weight: 500',
            'box-shadow: 0 12px 30px rgba(0,0,0,0.35)',
            'display: flex',
            'align-items: center',
            'gap: 0.6rem',
            'max-width: 92vw',
            'text-align: left',
            'border: 1px solid rgba(255,255,255,0.2)',
            'animation: fadeInUp 0.25s ease both'
        ].join(';');

        toast.innerHTML = '<i class="fa-solid ' +
            (type === 'success' ? 'fa-circle-check' : 'fa-circle-info') +
            ' fs-6"></i><span>' + message + '</span>';

        document.body.appendChild(toast);
        setTimeout(function () {
            toast.style.transition = 'opacity 0.3s ease';
            toast.style.opacity = '0';
            setTimeout(function () { toast.remove(); }, 320);
        }, 4000);
    }

    // ---- Update Install Button UI based on OS & State ----
    function updateInstallUI(justInstalled) {
        if (!deferredPrompt && window.__deferredPwaPrompt) {
            deferredPrompt = window.__deferredPwaPrompt;
        }

        const env = getEnv();
        const wrapper = document.getElementById('pwaInstallWrapper');
        const btn = document.getElementById('pwaInstallBtn');
        const iconEl = document.getElementById('pwaInstallIcon');
        const titleEl = document.getElementById('pwaInstallTitle');
        const subtitleEl = document.getElementById('pwaInstallSubtitle');
        const badgeEl = document.getElementById('pwaInstallBadge');
        const installedBadge = document.getElementById('pwaInstalledBadge');
        const modalDirectBtn = document.getElementById('pwaModalDirectInstallBtn');

        // Standalone / Already installed state
        if (env.isStandalone || justInstalled) {
            if (btn) btn.classList.add('d-none');
            if (installedBadge) installedBadge.classList.remove('d-none');
            if (modalDirectBtn) modalDirectBtn.classList.add('d-none');
            return;
        }

        if (wrapper) wrapper.classList.remove('d-none');
        if (btn) btn.classList.remove('d-none');
        if (installedBadge) installedBadge.classList.add('d-none');

        if (modalDirectBtn) {
            modalDirectBtn.classList.toggle('d-none', !deferredPrompt);
        }

        if (!btn) return;

        if (env.isIOS) {
            if (iconEl) iconEl.className = 'fa-brands fa-apple';
            if (titleEl) titleEl.textContent = 'ติดตั้งแอปลงมือถือ (iOS)';
            if (subtitleEl) subtitleEl.textContent = 'แตะดูวิธีเพิ่มแอปลงหน้าจอโฮม iPhone / iPad';
            if (badgeEl) {
                badgeEl.textContent = 'วิธีติดตั้ง';
                badgeEl.className = 'pwa-chip pwa-chip-ios';
            }
        } else if (env.isAndroid && deferredPrompt) {
            if (iconEl) iconEl.className = 'fa-brands fa-android';
            if (titleEl) titleEl.textContent = 'ติดตั้งแอปลงมือถือ Android';
            if (subtitleEl) subtitleEl.textContent = 'แตะเพื่อดาวน์โหลดและเพิ่มไอคอนลงหน้าจอทันที';
            if (badgeEl) {
                badgeEl.textContent = 'ติดตั้งทันที';
                badgeEl.className = 'pwa-chip pwa-chip-ready';
            }
        } else if (env.isAndroid) {
            if (iconEl) iconEl.className = 'fa-brands fa-android';
            if (titleEl) titleEl.textContent = 'ติดตั้งแอปลงมือถือ Android';
            if (subtitleEl) subtitleEl.textContent = 'เพิ่มแอป GOOD GOV ไว้บนหน้าจอมือถือ';
            if (badgeEl) {
                badgeEl.textContent = 'ติดตั้งแอป';
                badgeEl.className = 'pwa-chip pwa-chip-android';
            }
        } else if (deferredPrompt) {
            if (iconEl) iconEl.className = 'fa-solid fa-download';
            if (titleEl) titleEl.textContent = 'ติดตั้งแอป GOOD GOV ทันที';
            if (subtitleEl) subtitleEl.textContent = 'คลิกเพื่อติดตั้งแอปลงเครื่อง (PWA)';
            if (badgeEl) {
                badgeEl.textContent = 'ติดตั้งทันที';
                badgeEl.className = 'pwa-chip pwa-chip-ready';
            }
        } else {
            if (iconEl) iconEl.className = 'fa-solid fa-mobile-screen-button';
            if (titleEl) titleEl.textContent = 'ติดตั้งแอปลงมือถือ';
            if (subtitleEl) subtitleEl.textContent = 'Android ติดตั้งทันที · iOS ดูวิธีเพิ่มหน้าจอโฮม';
            if (badgeEl) {
                badgeEl.textContent = 'ติดตั้งแอป';
                badgeEl.className = 'pwa-chip pwa-chip-default';
            }
        }
    }

    // ---- Open Guide Modal on Appropriate Platform Tab ----
    function openGuideModal(preferredTab) {
        const env = getEnv();
        const modalEl = document.getElementById('pwaInstallGuideModal');
        if (!modalEl || typeof bootstrap === 'undefined') return;

        // Show in-app browser warning if inside LINE / Facebook / Instagram
        const inAppAlertIOS = document.getElementById('pwaInAppAlertIOS');
        const inAppAlertAndroid = document.getElementById('pwaInAppAlertAndroid');
        if (inAppAlertIOS) {
            inAppAlertIOS.classList.toggle('d-none', !env.isInAppBrowser);
        }
        if (inAppAlertAndroid) {
            inAppAlertAndroid.classList.toggle('d-none', !env.isInAppBrowser);
        }

        const targetTab = preferredTab || (env.isIOS ? 'ios' : 'android');
        const tabBtn = document.getElementById(targetTab === 'ios' ? 'pwa-ios-tab' : 'pwa-android-tab');
        if (tabBtn) {
            const bsTab = bootstrap.Tab.getOrCreateInstance(tabBtn);
            bsTab.show();
        }

        const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
        modal.show();
    }

    // ---- Wait briefly for beforeinstallprompt if SW just activated ----
    function waitForNativePrompt(timeoutMs) {
        return new Promise(function (resolve) {
            if (deferredPrompt || window.__deferredPwaPrompt) {
                deferredPrompt = deferredPrompt || window.__deferredPwaPrompt;
                resolve(deferredPrompt);
                return;
            }
            let done = false;
            const finish = function (promptObj) {
                if (done) return;
                done = true;
                window.removeEventListener('pwa-prompt-ready', onReady);
                resolve(promptObj || null);
            };
            const onReady = function () {
                deferredPrompt = window.__deferredPwaPrompt || deferredPrompt;
                finish(deferredPrompt);
            };
            window.addEventListener('pwa-prompt-ready', onReady);
            setTimeout(function () { finish(null); }, timeoutMs || 1200);
        });
    }

    // ---- Execute Native 1-Tap Prompt ----
    async function runNativePrompt(promptEvent) {
        try {
            promptEvent.prompt();
            const choiceResult = await promptEvent.userChoice;
            if (choiceResult && choiceResult.outcome === 'accepted') {
                console.log('[PWA] User accepted native install prompt');
                deferredPrompt = null;
                window.__deferredPwaPrompt = null;
                const modalEl = document.getElementById('pwaInstallGuideModal');
                if (modalEl && typeof bootstrap !== 'undefined') {
                    const modalInstance = bootstrap.Modal.getInstance(modalEl);
                    if (modalInstance) modalInstance.hide();
                }
                showToastMessage('กำลังติดตั้งแอป GOOD GOV ลงหน้าจอมือถือ...', 'info');
            } else {
                console.log('[PWA] User dismissed native install prompt');
            }
            return true;
        } catch (err) {
            console.warn('[PWA] Native install prompt error:', err);
            return false;
        }
    }

    // ---- Trigger Install Action ----
    async function triggerInstall() {
        const env = getEnv();

        if (env.isStandalone) {
            showToastMessage('คุณกำลังใช้งานผ่านแอปพลิเคชัน GOOD GOV อยู่แล้ว', 'info');
            return;
        }

        // Sync if captured early
        if (!deferredPrompt && window.__deferredPwaPrompt) {
            deferredPrompt = window.__deferredPwaPrompt;
        }

        // iOS always requires guided Safari "Add to Home Screen" steps
        if (env.isIOS) {
            openGuideModal('ios');
            return;
        }

        // Native 1-tap PWA install for Android Chrome / Edge / Samsung Internet (and Desktop Chrome/Edge)
        if (deferredPrompt) {
            const ok = await runNativePrompt(deferredPrompt);
            if (!ok) openGuideModal('android');
            return;
        }

        // If on Android (not in-app browser) & secure context, wait briefly in case SW just finished activating
        if (env.isAndroid && !env.isInAppBrowser && env.isSecureContext) {
            const badgeEl = document.getElementById('pwaInstallBadge');
            const origBadge = badgeEl ? badgeEl.textContent : '';
            if (badgeEl) badgeEl.textContent = 'กำลังเตรียม...';
            const promptObj = await waitForNativePrompt(1400);
            if (badgeEl) badgeEl.textContent = origBadge;
            if (promptObj) {
                const ok = await runNativePrompt(promptObj);
                if (ok) return;
            }
        }

        // Fallback guide modal (e.g., LINE in-app browser, Incognito mode, HTTP non-HTTPS, Firefox, or already installed)
        openGuideModal('android');
    }

    // ---- Keep Internal Links Inside Standalone PWA ----
    function optimizeStandaloneNavigation() {
        const env = getEnv();
        if (!env.isStandalone) return;

        document.body.classList.add('pwa-standalone-mode');

        document.querySelectorAll('a[target="_blank"]').forEach(function (link) {
            const href = link.getAttribute('href') || '';
            if (href && !href.startsWith('http://') && !href.startsWith('https://') && !href.startsWith('mailto:') && !href.startsWith('tel:')) {
                link.removeAttribute('target');
            }
        });
    }

    // ---- Copy Current URL Helper ----
    function copyAppUrl(btnEl) {
        const url = window.location.href;
        const onCopied = function () {
            if (btnEl) {
                const orig = btnEl.innerHTML;
                btnEl.innerHTML = '<i class="fa-solid fa-check me-1"></i>คัดลอกลิงก์แล้ว';
                setTimeout(function () { btnEl.innerHTML = orig; }, 2200);
            }
            showToastMessage('คัดลอกลิงก์แล้ว นำไปวางใน Safari หรือ Chrome เพื่อติดตั้งแอป', 'success');
        };

        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(url).then(onCopied).catch(function () {
                fallbackCopy(url, onCopied);
            });
        } else {
            fallbackCopy(url, onCopied);
        }
    }

    function fallbackCopy(text, cb) {
        const input = document.createElement('input');
        input.value = text;
        document.body.appendChild(input);
        input.select();
        try { document.execCommand('copy'); } catch (e) {}
        document.body.removeChild(input);
        if (cb) cb();
    }

    // ---- Init ----
    registerServiceWorker();

    function initDOM() {
        updateInstallUI();
        optimizeStandaloneNavigation();

        document.querySelectorAll('[data-pwa-install], #pwaInstallBtn').forEach(function (el) {
            el.addEventListener('click', function (e) {
                e.preventDefault();
                triggerInstall();
            });
        });

        const modalDirectBtn = document.getElementById('pwaModalDirectInstallBtn');
        if (modalDirectBtn) {
            modalDirectBtn.addEventListener('click', function (e) {
                e.preventDefault();
                triggerInstall();
            });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initDOM);
    } else {
        initDOM();
    }

    // Expose public API
    window.SmartGovPWA = {
        getEnv: getEnv,
        triggerInstall: triggerInstall,
        openGuideModal: openGuideModal,
        copyAppUrl: copyAppUrl,
        hasNativePrompt: function () { return !!(deferredPrompt || window.__deferredPwaPrompt); }
    };
})();
