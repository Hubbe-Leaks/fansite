"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Icon } from "@/components/Icon/Icon";

interface SearchInputProps {
    id: string;
    placeholder: string;
    defaultValue?: string;
    clearHref: string;
}

/**
 * Campo da busca com "×" para apagar o texto: aparece assim que há algo digitado.
 * Se já havia uma busca aplicada, apagar também volta para a lista sem busca.
 */
export function SearchInput({ id, placeholder, defaultValue = "", clearHref }: SearchInputProps) {
    const router = useRouter();
    const inputRef = useRef<HTMLInputElement>(null);
    const [value, setValue] = useState(defaultValue);

    function clear() {
        setValue("");
        inputRef.current?.focus();
        if (defaultValue) {
            router.push(clearHref);
        }
    }

    return (
        <>
            <input
                ref={inputRef}
                id={id}
                className="feed-search__input"
                type="search"
                name="q"
                value={value}
                onChange={(event) => setValue(event.target.value)}
                placeholder={placeholder}
                enterKeyHint="search"
                autoComplete="off"
            />
            {value && (
                <button type="button" className="feed-search__clear" onClick={clear} aria-label="Apagar texto da busca">
                    <Icon name="close" size={16} />
                </button>
            )}
        </>
    );
}
