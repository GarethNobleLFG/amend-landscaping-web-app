import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Palette, Save, Check, Loader2 } from 'lucide-react';
import { usePrimaryColorSetting } from '../hooks/settingsHooks';

const HEX_REGEX = /^#[0-9a-fA-F]{6}$/;
const DEFAULT_COLOR = '#15803d';

const WebsiteThemeTab = () => {
    const { setting, isLoading, error, getPrimaryColorSetting, updatePrimaryColorSetting } =
        usePrimaryColorSetting();

    const [color, setColor] = useState(DEFAULT_COLOR);
    const [syncedValue, setSyncedValue] = useState(null);
    const [isSaving, setIsSaving] = useState(false);
    const [saved, setSaved] = useState(false);
    const [validationError, setValidationError] = useState('');

    useEffect(() => {
        getPrimaryColorSetting();
    }, [getPrimaryColorSetting]);

    const fetchedHex =
        setting?.value && HEX_REGEX.test(setting.value)
            ? setting.value.toLowerCase()
            : null;

    if (fetchedHex && fetchedHex !== syncedValue) {
        setSyncedValue(fetchedHex);
        setColor(fetchedHex);
    }

    const handleHexChange = (e) => {
        const raw = e.target.value;
        const normalized = raw.startsWith('#') ? raw : `#${raw}`;
        setColor(normalized.slice(0, 7));
        if (validationError) setValidationError('');
        if (saved) setSaved(false);
    };

    const handlePickerChange = (e) => {
        setColor(e.target.value.toLowerCase());
        if (validationError) setValidationError('');
        if (saved) setSaved(false);
    };

    const handleSave = async () => {
        if (!HEX_REGEX.test(color)) {
            setValidationError('Enter a valid 6-digit hex code (e.g. #15803d).');
            return;
        }

        setIsSaving(true);
        setValidationError('');
        const normalized = color.toLowerCase();
        const result = await updatePrimaryColorSetting(
            normalized,
            setting?.description || 'Primary website/UI color used for SSR theme variables'
        );
        setIsSaving(false);

        if (result?.success !== false) {
            setSyncedValue(normalized);
            document.documentElement.style.setProperty('--color-primary', normalized);
            setSaved(true);
            setTimeout(() => setSaved(false), 2500);
        } else {
            setValidationError(result?.error || error?.message || 'Failed to update primary color.');
        }
    };

    const isDirty = color.toLowerCase() !== (setting?.value || DEFAULT_COLOR).toLowerCase();

    return (
        <div className="space-y-6 selection:bg-[var(--color-primary-200)]">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-2xl font-bold flex items-center gap-2">
                        <Palette className="text-[var(--color-primary-600)]" /> Website Theme
                    </h2>
                    <p className="text-gray-500 text-sm">
                        Select the primary color used across the site theme.
                    </p>
                </div>
            </div>

            {isLoading && !setting ? (
                <div className="flex justify-center py-20">
                    <Loader2 className="animate-spin text-[var(--color-primary-600)] w-10 h-10" />
                </div>
            ) : (
                <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white rounded-3xl shadow-sm border border-gray-100 py-16 px-6 flex flex-col items-center justify-center gap-6"
                >
                    <label
                        htmlFor="primary-color-picker"
                        className="relative w-36 h-36 rounded-3xl shadow-md border-4 border-white ring-1 ring-gray-200 cursor-pointer transition-transform hover:scale-105 flex items-center justify-center overflow-hidden"
                        style={{ backgroundColor: HEX_REGEX.test(color) ? color : DEFAULT_COLOR }}
                        title="Click to pick a color"
                    >
                        <input
                            id="primary-color-picker"
                            type="color"
                            value={HEX_REGEX.test(color) ? color : DEFAULT_COLOR}
                            onChange={handlePickerChange}
                            className="sr-only"
                        />
                    </label>

                    <input
                        type="text"
                        value={color}
                        onChange={handleHexChange}
                        aria-label="Primary color hex value"
                        spellCheck={false}
                        className="w-44 text-center font-mono text-lg font-bold tracking-wider uppercase px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-[var(--color-primary-500)]"
                    />

                    {validationError && (
                        <p className="text-sm text-red-500 font-medium">{validationError}</p>
                    )}

                    <button
                        type="button"
                        onClick={handleSave}
                        disabled={isSaving || !isDirty}
                        className="bg-[var(--color-primary-700)] hover:bg-[var(--color-primary-800)] text-white px-6 py-2.5 rounded-xl font-bold flex items-center gap-2 transition-all shadow-md disabled:opacity-50"
                    >
                        {isSaving ? (
                            <Loader2 className="animate-spin w-4 h-4" />
                        ) : saved ? (
                            <Check className="w-4 h-4" />
                        ) : (
                            <Save className="w-4 h-4" />
                        )}
                        {saved ? 'Saved' : 'Save Color'}
                    </button>
                </motion.div>
            )}
        </div>
    );
};

export default WebsiteThemeTab;