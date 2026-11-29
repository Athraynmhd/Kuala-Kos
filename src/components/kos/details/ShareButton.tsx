"use client";
import { useState } from "react";

/** Bagikan lewat menu bawaan perangkat; bila tidak ada, salin tautan. */
export default function ShareButton({ title }: { title: string }) {
    const [copied, setCopied] = useState(false);
    const share = async () => {
        const url = window.location.href;
        if (navigator.share) {
            await navigator.share({ title, url }).catch(() => undefined);
            return;
        }
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };
    return <button type="button" className="tf-btn btn-border btn-px-24" onClick={share}>
        <i className="icon-ShareNetwork" aria-hidden="true" /> <span aria-live="polite">{copied ? "Tautan disalin" : "Bagikan"}</span>
    </button>;
}
