"use client";

import React from "react";

interface OffcanvasProps {
    isOpen: boolean;
    onClose: () => void;
    position?: "start" | "end";
    children: React.ReactNode;
}

/** Animasi geser memakai transisi CSS bawaan Bootstrap untuk kelas `show`. */
export default function Offcanvas({ isOpen, onClose, position = "end", children }: OffcanvasProps) {
    return (
        <>
            {isOpen && <div className="offcanvas-backdrop fade show" onClick={onClose} />}
            <div className={`offcanvas offcanvas-${position}${isOpen ? " show" : ""}`} aria-hidden={!isOpen} inert={!isOpen} onClick={(e) => e.stopPropagation()}>
                {children}
            </div>
        </>
    );
}
