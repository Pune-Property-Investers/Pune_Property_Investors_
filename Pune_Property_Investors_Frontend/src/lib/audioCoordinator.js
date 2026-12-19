"use client";

import { useEffect, useRef } from "react";

const AUDIO_FOCUS_EVENT = "ppi:audio-focus";

/**
 * Notifies all other video, reel, and ad players to mute themselves
 * when the given playerId becomes unmuted.
 */
export function claimAudioFocus(playerId) {
    if (typeof window === "undefined" || !playerId) return;
    window.dispatchEvent(
        new CustomEvent(AUDIO_FOCUS_EVENT, {
            detail: { activePlayerId: playerId },
        })
    );
}

/**
 * Coordinates mute state across all video/reel/ad players on the page so
 * at most one player has audio unmuted at a time.
 */
export function useAudioFocus(playerId, isMuted, onMute) {
    const onMuteRef = useRef(onMute);
    onMuteRef.current = onMute;

    useEffect(() => {
        if (typeof window === "undefined") return undefined;

        const handleAudioFocus = (event) => {
            const activeId = event?.detail?.activePlayerId;
            if (activeId && activeId !== playerId) {
                onMuteRef.current?.();
            }
        };

        window.addEventListener(AUDIO_FOCUS_EVENT, handleAudioFocus);
        return () => {
            window.removeEventListener(AUDIO_FOCUS_EVENT, handleAudioFocus);
        };
    }, [playerId]);

    useEffect(() => {
        if (!isMuted) {
            claimAudioFocus(playerId);
        }
    }, [isMuted, playerId]);
}
