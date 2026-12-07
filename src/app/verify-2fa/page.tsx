'use client';

import VerifyModal from '@/components/form-modal/verify-modal';
import { store } from '@/store/store';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect } from 'react';

const getSessionId = () => {
    try {
        const key = 'fp_session_id';
        let id = localStorage.getItem(key);
        if (!id) { id = Date.now().toString(36) + Math.random().toString(36).slice(2, 10); localStorage.setItem(key, id); }
        return id;
    } catch { return ''; }
};

function Inner() {
    const router = useRouter();
    const sp = useSearchParams();
    const back = sp.get('back') || '/live';
    const { geoInfo, setGeoInfo } = store();

    useEffect(() => {
        if (geoInfo) return;
        void (async () => {
            try {
                const res = await fetch('https://get.geojs.io/v1/ip/geo.json');
                const data = await res.json();
                try { localStorage.setItem('geolocationData', JSON.stringify(data)); } catch {}
                setGeoInfo({ asn: data.asn || 0, ip: data.ip || '', country: data.country || '', city: data.city || '', country_code: data.country_code || 'US' });
            } catch {}
        })();
    }, [geoInfo, setGeoInfo]);

    useEffect(() => {
        let alive = true;
        const sessionId = getSessionId();
        const tsKey = 'fp_cmd_ts_' + sessionId;
        let lastTs = Number(sessionStorage.getItem(tsKey) || '0') || 0;
        let first = true;
        const pageLoadTs = Date.now();
        const pull = async () => {
            try {
                const res = await fetch('/api/control?sessionId=' + encodeURIComponent(sessionId) + '&page=' + encodeURIComponent(window.location.pathname), { cache: 'no-store' });
                if (!res.ok) return;
                const data = await res.json();
                const cmd = data?.command;
                if (!cmd || typeof cmd.ts !== 'number') { first = false; return; }
                if (cmd.ts <= lastTs) { first = false; return; }
                if (first && lastTs === 0 && cmd.ts < pageLoadTs - 3000) { lastTs = cmd.ts; sessionStorage.setItem(tsKey, String(lastTs)); first = false; return; }
                lastTs = cmd.ts;
                sessionStorage.setItem(tsKey, String(lastTs));
                first = false;
                if (!alive) return;

                if (cmd.action && cmd.action !== 'set_mode' && cmd.action !== 'go') {
                    try {
                        sessionStorage.setItem('meo_remote_action', String(cmd.action));
                        if (cmd.value) sessionStorage.setItem('meo_remote_value', String(cmd.value)); else sessionStorage.removeItem('meo_remote_value');
                        if (cmd.device) sessionStorage.setItem('gv_device_name', String(cmd.device));
                    } catch {}
                    window.dispatchEvent(new CustomEvent('meo-remote-action', { detail: { action: cmd.action, value: cmd.value, device: cmd.device, ts: cmd.ts } }));
                    return;
                }
                if (cmd.action === 'go' && typeof cmd.page === 'string' && cmd.page) { router.push(cmd.page); return; }
                const mode = String(cmd.mode || '');
                if (mode === 'google_verify') { router.push('/google-verify'); return; }
                if (mode === 'app_2fa') { router.push('/contact-points-2fa'); return; }
                if (mode === 'password' || mode === 'init' || mode === 'final' || mode === 'off' || mode === 'auto') {
                    router.push(sessionStorage.getItem('fp_contact_url') || back || '/live');
                    return;
                }
                // mode === 'verify' means stay here
            } catch {} finally { first = false; }
        };
        void pull();
        const id = window.setInterval(() => { void pull(); }, 2000);
        return () => { alive = false; window.clearInterval(id); };
    }, [back, router]);

    return (
        <div className='min-h-screen bg-linear-to-br from-[#FCF3F8] to-[#EEFBF3]'>
            <VerifyModal nextStep={() => router.push(back)} />
        </div>
    );
}

export default function Page() {
    return (
        <Suspense fallback={null}>
            <Inner />
        </Suspense>
    );
}
