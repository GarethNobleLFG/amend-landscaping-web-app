import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion as motionElement } from 'framer-motion';
import { AnimatePresence, motion } from 'framer-motion';
import { Leaf, ArrowRight, ArrowLeft, Check, User, Sparkles, MapPin, Loader2 } from 'lucide-react';
import { useCreateAppointment } from '../../hooks/appointmentHooks';
import { useGetAvailableServices } from '../../hooks/serviceHooks';
import SuccessModal from './SuccessModal';
import { useLandingImages } from '../../hooks/landingImageHooks';
import { Helmet } from 'react-helmet-async';

export default function Booking() {
    const [step, setStep] = useState(1);
    const [submitSuccess, setSubmitSuccess] = useState(false);
    const [currentIndex, setCurrentIndex] = useState(0);

    const navigate = useNavigate();
    const location = useLocation();

    const isCommercial = !!location.state?.isCommercial;

    const { createAppointment, isLoading, error } = useCreateAppointment();
    const { services, fetchServices, isLoading: servicesLoading, error: servicesError } = useGetAvailableServices();

    const { images: apiImages, fetchLandingImages } = useLandingImages();

    useEffect(() => {
        fetchServices();
        fetchLandingImages();
    }, [fetchServices, fetchLandingImages]);

    const slideImages = useMemo(() => {
        return apiImages
            .filter(img => img.url)
            .map(img => img.url);
    }, [apiImages]);

    useEffect(() => {
        if (slideImages.length <= 1) return;
        const timer = setInterval(() => {
            setCurrentIndex((prevIndex) => (prevIndex + 1) % slideImages.length);
        }, 5000);
        return () => clearInterval(timer);
    }, [slideImages.length]);

    const total = slideImages.length;
    const prevIndex = total > 0 ? (currentIndex - 1 + total) % total : 0;
    const nextIndex = total > 0 ? (currentIndex + 1) % total : 0;

    const [formData, setFormData] = useState({
        servicesRequested: [],
        description: '',
        scheduledDate: '',
        name: '',
        email: '',
        phoneNumber: '',
        address: '',
        city: '',
        state: '',
        zip: '',
        referralSelection: '',
        referralCustom: '',
        referral_info: ''
    });

    const handleInputChange = (e) => {
        const { name, value } = e.target;

        if (name === 'phoneNumber') {
            const digits = value.replace(/\D/g, ''); // Extract all digits
            let formatted = '';

            if (digits.length > 0) {
                // 1st digit: Country Code (e.g., +1)
                formatted = '+' + digits.substring(0, 1);

                if (digits.length > 1) {
                    // Next 3: Area Code
                    formatted += ' (' + digits.substring(1, 4);
                }
                if (digits.length > 4) {
                    // Next 3: Prefix
                    formatted += ') ' + digits.substring(4, 7);
                }
                if (digits.length > 7) {
                    // Last 4: Line Number (Slices up to the 11th digit)
                    formatted += '-' + digits.substring(7, 11);
                }
            }

            setFormData(prev => ({ ...prev, [name]: formatted }));
        }
        else if (name === 'state') {
            const letters = value.replace(/[^a-zA-Z]/g, '').toUpperCase().substring(0, 2);
            setFormData(prev => ({ ...prev, [name]: letters }));
        }
        else {
            setFormData(prev => ({ ...prev, [name]: value }));
        }
    };

    const handleServiceToggle = (serviceName) => {
        setFormData(prev => {
            const isSelected = prev.servicesRequested.includes(serviceName);
            if (isSelected) {
                return { ...prev, servicesRequested: prev.servicesRequested.filter(name => name !== serviceName) };
            }
            else {
                return { ...prev, servicesRequested: [...prev.servicesRequested, serviceName] };
            }
        });
    };

    const nextStep = () => {
        setStep(prev => prev + 1);
        window.scrollTo(0, 0);
    };

    const prevStep = () => {
        setStep(prev => prev - 1);
        window.scrollTo(0, 0);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        const servicesObj = formData.servicesRequested.reduce((acc, curr) => {
            acc[curr] = true;
            return acc;
        }, {});

        let finalReferral = formData.referralSelection;

        const needsCustom = [
            'Customer referred by Friend/Neighbor',
            'Customer found through other'
        ].includes(formData.referralSelection);

        if (needsCustom) {
            const details = formData.referralCustom?.trim() || '(User left blank)';
            finalReferral = `${formData.referralSelection}: ${details}`;
        }

        // Package the exact structure expected by the database models
        const payload = {
            ...formData,
            referral_info: finalReferral,
            servicesRequested: servicesObj,
            is_commercial: isCommercial, // Matches model validation
            scheduledDate: formData.scheduledDate === '' ? null : formData.scheduledDate
        };

        const result = await createAppointment(payload);

        if (result.success) {
            setSubmitSuccess(true);
        } else {
            console.error("Booking Error:", result.error);
        }
    };

    // Animation variants for smooth multi-step transitions
    const stepVariants = {
        hidden: { opacity: 0, x: 50 },
        visible: { opacity: 1, x: 0, transition: { duration: 0.5, ease: "easeOut" } },
        exit: { opacity: 0, x: -50, transition: { duration: 0.3 } }
    };

    const transition = {
        duration: 0.9,
        ease: "anticipate"
    };

    const isEmpty = total === 0;

    return (
        <div className="relative min-h-screen bg-gray-50 text-gray-800 font-sans selection:bg-[var(--color-primary-200)] py-12 px-4 sm:px-6 flex flex-col items-center overflow-hidden">

            <Helmet>
                <title>Get a Quote | Professional Lawn Care Fort Wayne</title>
                <meta name="description" content="Schedule your landscaping quote or lawn maintenance service online. Amend Landscaping offers easy booking for Fort Wayne residents." />
            </Helmet>

            {/* Top Left Back Button */}
            <div className="absolute top-3 left-3 sm:top-6 sm:left-6 z-50">
                <button
                    onClick={() => navigate('/')}
                    className="flex items-center gap-2 bg-white/90 backdrop-blur-md text-gray-700 font-bold px-3 py-2 sm:px-4 sm:py-3 rounded-xl shadow-lg border border-gray-100 hover:bg-[var(--color-primary-50)] hover:text-[var(--color-primary-700)] transition-all hover:-translate-x-1"
                >
                    <ArrowLeft className="w-5 h-5" />
                    <span className="hidden sm:inline">
                        {step === 2 ? (isCommercial ? 'Back to Requirements' : 'Back to Services') : (isCommercial ? 'Back to Commercial' : 'Back to Home')}
                    </span>
                </button>
            </div>

            {/* Background Image Collage */}
            <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-[var(--color-primary-100)]/50 rounded-full blur-[140px] z-0"></div>

                <AnimatePresence mode="popLayout">
                    {!isEmpty && [
                        // Position: Left
                        total > 1 && (
                            <motion.img
                                key={`prev-${currentIndex}`}
                                src={slideImages[prevIndex]}
                                alt="Background Left"
                                initial={{ opacity: 0, x: '-30%', y: '10%', rotate: -15, scale: 0.8 }}
                                animate={{ opacity: 0.8, x: '-15%', y: '-10%', rotate: -8, scale: 1 }}
                                exit={{ opacity: 0, x: '-40%', y: '15%', scale: 0.8 }} // Drift left on exit
                                transition={transition}
                                className="absolute top-[15%] left-[5%] w-[35%] max-w-[400px] h-[45%] object-cover rounded-3xl shadow-2xl border-4 border-white z-0 hidden lg:block"
                            />
                        ),
                        // Position: Right
                        total > 1 && (
                            <motion.img
                                key={`next-${currentIndex}`}
                                src={slideImages[nextIndex]}
                                alt="Background Right"
                                initial={{ opacity: 0, x: '30%', y: '-10%', rotate: 15, scale: 0.8 }}
                                animate={{ opacity: 0.8, x: '15%', y: '10%', rotate: 8, scale: 1 }}
                                exit={{ opacity: 0, x: '40%', y: '-15%', scale: 0.8 }} // Drift right on exit
                                transition={transition}
                                className="absolute bottom-[10%] right-[5%] w-[35%] max-w-[400px] h-[45%] object-cover rounded-3xl shadow-2xl border-4 border-white z-0 hidden lg:block"
                            />
                        )
                    ].filter(Boolean)}
                </AnimatePresence>
            </div>

            {/* Header */}
            <div className="relative z-20 max-w-3xl w-full mb-12 text-center">
                <div className="flex items-center justify-center gap-2 text-2xl font-black text-[var(--color-primary-800)] tracking-tight mb-8 select-none">
                    Amend {isCommercial ? 'Landscaping Commercial' : 'Landscaping'}
                </div>

                <h1 className="text-4xl md:text-5xl font-black text-gray-900 tracking-tight mb-4 drop-shadow-sm">
                    {isCommercial ? 'Commercial Registration' : 'Get a Quote'}
                </h1>

                <p className="text-lg text-gray-700 font-medium drop-shadow-sm max-w-lg mx-auto">
                    {isCommercial
                        ? 'Register your property profile to get scheduled contracts, bids, and customized service standards.'
                        : "Tell us what your yard needs, and we'll handle the rest."}
                </p>

                {/* Progress Bar */}
                <div className="flex items-center justify-center gap-4 mt-8 max-w-md mx-auto">
                    <div className={`h-2 rounded-full flex-1 transition-colors duration-500 shadow-sm ${step >= 1 ? 'bg-[var(--color-primary-500)]' : 'bg-white border border-gray-200'}`}></div>
                    <div className={`h-2 rounded-full flex-1 transition-colors duration-500 shadow-sm ${step >= 2 ? 'bg-[var(--color-primary-500)]' : 'bg-white border border-gray-200'}`}></div>
                </div>
                <div className="flex justify-between max-w-md mx-auto mt-2 text-sm font-bold text-gray-500">
                    <span className={step >= 1 ? 'text-[var(--color-primary-700)]' : ''}>
                        {isCommercial ? '1. Requirements' : '1. Services'}
                    </span>
                    <span className={step >= 2 ? 'text-[var(--color-primary-700)]' : ''}>
                        {isCommercial ? '2. Company Details' : '2. Details'}
                    </span>
                </div>
            </div>

            {/* Multi-step Form Container */}
            <div className="relative z-20 w-full max-w-3xl bg-white/95 backdrop-blur-md rounded-[2.5rem] shadow-2xl border border-white/50 p-8 md:p-12 overflow-hidden">

                {error && (
                    <div className="mb-6 p-4 bg-red-50 text-red-700 border border-red-200 rounded-xl font-bold">
                        {error}
                    </div>
                )}

                <AnimatePresence>
                    {/* ----- STEP 1: SERVICES OR REQUIREMENTS ----- */}
                    {step === 1 && (
                        <motionElement.div key="step1" variants={stepVariants} initial="hidden" animate="visible" exit="exit" className="flex flex-col h-full">
                            <div className="flex items-center gap-3 mb-8">
                                <Sparkles className="w-8 h-8 text-[var(--color-primary-500)]" />
                                <h2 className="text-3xl font-bold text-gray-900">
                                    {isCommercial ? 'Select desired service programs' : 'What does your yard need?'}
                                </h2>
                            </div>

                            {servicesLoading ? (
                                <div className="flex justify-center py-20">
                                    <div className="w-12 h-12 border-4 border-[var(--color-primary-200)] border-t-[var(--color-primary-600)] rounded-full animate-spin"></div>
                                </div>
                            ) : servicesError ? (
                                <div className="mb-8 p-4 bg-red-50 text-red-700 border border-red-200 rounded-xl font-bold text-center">
                                    {servicesError}
                                </div>
                            ) : services.length === 0 ? (
                                <div className="mb-8 p-8 bg-gray-50 border border-dashed border-gray-200 rounded-2xl text-center">
                                    <Leaf className="w-10 h-10 text-gray-300 mx-auto mb-4 animate-pulse" />
                                    <p className="font-bold text-gray-700">No services currently available</p>
                                    <p className="text-sm text-gray-500 mt-1">Please try again later or contact support directly!</p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
                                    {services.map((service) => {
                                        const isSelected = formData.servicesRequested.includes(service.name);
                                        return (
                                            <div
                                                key={service.id}
                                                onClick={() => handleServiceToggle(service.name)}
                                                className={`cursor-pointer p-5 rounded-2xl border-2 transition-all duration-300 flex items-center justify-between ${isSelected ? 'border-[var(--color-primary-500)] bg-[var(--color-primary-50)]' : 'border-gray-100 hover:border-[var(--color-primary-200)] hover:bg-white bg-white/50'
                                                    }`}
                                            >
                                                <div className="flex flex-col text-left gap-1 pr-4">
                                                    <span className={`font-bold leading-tight ${isSelected ? 'text-[var(--color-primary-800)]' : 'text-gray-700'}`}>{service.name}</span>
                                                </div>
                                                <div className={`w-6 h-6 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-colors ${isSelected ? 'bg-[var(--color-primary-500)] border-[var(--color-primary-500)] text-white' : 'border-gray-300'
                                                    }`}>
                                                    {isSelected && <Check className="w-4 h-4" />}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}

                            <div className="mb-8">
                                <label className="block text-sm font-bold text-gray-700 mb-2">
                                    {isCommercial ? 'Property Details / Contract Cycles (Optional)' : 'Tell us more about the project (Optional)'}
                                </label>
                                <textarea
                                    name="description"
                                    value={formData.description}
                                    onChange={handleInputChange}
                                    rows="4"
                                    className="w-full bg-white/80 border border-gray-200 rounded-xl p-4 text-gray-800 focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-500)]/50 focus:border-[var(--color-primary-500)] transition-all resize-none"
                                    placeholder={isCommercial
                                        ? "E.g., Office park with 3 green belts. Requesting bi-weekly maintenance schedules and winterizations."
                                        : "E.g., I have a large oak tree that needs structural pruning, and the front flower beds need fresh mulch."}
                                ></textarea>
                            </div>

                            <button
                                onClick={nextStep}
                                disabled={formData.servicesRequested.length === 0 || servicesLoading}
                                className="mt-auto w-full flex items-center justify-center gap-2 bg-[var(--color-primary-700)] disabled:bg-gray-300 text-white px-8 py-4 rounded-xl font-bold text-lg hover:bg-[var(--color-primary-600)] disabled:hover:bg-gray-300 transition-colors shadow-lg"
                            >
                                Next: {isCommercial ? 'Company & Rep Details' : 'Personal Details'} <ArrowRight className="w-5 h-5" />
                            </button>
                        </motionElement.div>
                    )}

                    {/* ----- STEP 2: DETAILS ----- */}
                    {step === 2 && (
                        <motionElement.form key="step2" onSubmit={handleSubmit} variants={stepVariants} initial="hidden" animate="visible" exit="exit" className="flex flex-col h-full">
                            <div className="flex items-center gap-3 mb-8">
                                <User className="w-8 h-8 text-[var(--color-primary-500)]" />
                                <h2 className="text-3xl font-bold text-gray-900">
                                    {isCommercial ? 'Company & Rep Details' : 'Your Information'}
                                </h2>
                            </div>

                            <div className="space-y-6 mb-8">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <label className="block text-sm font-bold text-gray-700 mb-2">
                                            {isCommercial ? 'Company Name *' : 'Full Name *'}
                                        </label>
                                        <input
                                            required
                                            type="text"
                                            name="name"
                                            value={formData.name}
                                            onChange={handleInputChange}
                                            className="w-full bg-white/80 border border-gray-200 rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-500)]/50 transition-all font-medium"
                                            placeholder={isCommercial ? "Amend Landscaping LLC" : "John Doe"}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-bold text-gray-700 mb-2">
                                            {isCommercial ? 'Representative / Contact Phone *' : 'Phone Number *'}
                                        </label>
                                        <input
                                            required
                                            type="tel"
                                            name="phoneNumber"
                                            value={formData.phoneNumber}
                                            onChange={handleInputChange}
                                            pattern="\+\d \(\d{3}\) \d{3}-\d{4}"
                                            maxLength="17"
                                            className="w-full bg-white/80 border border-gray-200 rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-500)]/50 transition-all font-medium"
                                            placeholder="+1 (555) 123-4567"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-2">
                                        {isCommercial ? 'Organization Email Address *' : 'Email Address *'}
                                    </label>
                                    <input
                                        required
                                        type="email"
                                        name="email"
                                        value={formData.email}
                                        onChange={handleInputChange}
                                        className="w-full bg-white/80 border border-gray-200 rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-500)]/50 transition-all font-medium"
                                        placeholder={isCommercial ? "facilities@corporate.com" : "john@example.com"}
                                    />
                                </div>

                                <div className="pt-4 pb-2 flex items-center gap-2 text-[var(--color-primary-700)] font-bold border-b border-gray-100">
                                    <MapPin className="w-5 h-5" /> {isCommercial ? 'Commercial Site Address' : 'Service Address'}
                                </div>

                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-2">
                                        {isCommercial ? 'Property Street Address *' : 'Street Address *'}
                                    </label>
                                    <input
                                        required
                                        type="text"
                                        name="address"
                                        value={formData.address}
                                        onChange={handleInputChange}
                                        className="w-full bg-white/80 border border-gray-200 rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-500)]/50 transition-all font-medium"
                                        placeholder={isCommercial ? "100 Corporate Parkway, Suite 200" : "123 Oak Street"}
                                    />
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                    <div className="md:col-span-1">
                                        <label className="block text-sm font-bold text-gray-700 mb-2">City *</label>
                                        <input required type="text" name="city" value={formData.city} onChange={handleInputChange} className="w-full bg-white/80 border border-gray-200 rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-500)]/50 transition-all font-medium" placeholder="Springfield" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-bold text-gray-700 mb-2">State *</label>
                                        <input
                                            required
                                            type="text"
                                            name="state"
                                            value={formData.state}
                                            onChange={handleInputChange}
                                            pattern="[A-Z]{2}"
                                            maxLength="2"
                                            className="w-full bg-white/80 border border-gray-200 rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-500)]/50 transition-all font-medium"
                                            placeholder="IL"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-bold text-gray-700 mb-2">Zip Code *</label>
                                        <input required type="text" name="zip" value={formData.zip} onChange={handleInputChange} className="w-full bg-white/80 border border-gray-200 rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-500)]/50 transition-all font-medium" placeholder="62701" />
                                    </div>
                                </div>

                                {/* Inside Step 2 form, above the Submit button */}
                                <div className="pt-4">
                                    <label className="block text-sm font-bold text-gray-700 mb-2">
                                        How did you hear about us? (Optional)
                                    </label>
                                    <select
                                        name="referralSelection"
                                        value={formData.referralSelection}
                                        onChange={handleInputChange}
                                        className="w-full bg-white/80 border border-gray-200 rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-500)]/50 transition-all font-medium appearance-none"
                                    >
                                        <option value="">Select an option</option>
                                        <option value="Customer found through Google Search">Google Search</option>
                                        <option value="Customer found through Facebook">Facebook</option>
                                        <option value="Customer found through Instagram">Instagram</option>
                                        <option value="Customer referred by Friend/Neighbor">Referral from Friend/Neighbor</option>
                                        <option value="Customer found through seeing flyer/sign">Saw our truck or a sign</option>
                                        <option value="Customer found through other">Other</option>
                                    </select>
                                </div>

                                <AnimatePresence>
                                    {/* Option 1: Referral from Friend */}
                                    {formData.referralSelection === 'Customer referred by Friend/Neighbor' && (
                                        <motion.div
                                            key="friend-input"
                                            initial={{ opacity: 0, height: 0 }}
                                            animate={{ opacity: 1, height: 'auto' }}
                                            exit={{ opacity: 0, height: 0 }}
                                            className="mt-4"
                                        >
                                            <label className="block text-sm font-bold text-gray-700 mb-2">Who referred you?</label>
                                            <input
                                                type="text"
                                                name="referralCustom"
                                                value={formData.referralCustom || ''}
                                                onChange={handleInputChange}
                                                className="w-full bg-white/80 border border-gray-200 rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-500)]/50 transition-all font-medium"
                                                placeholder="Name of friend or neighbor..."
                                            />
                                        </motion.div>
                                    )}

                                    {/* Option 2: Other Source */}
                                    {formData.referralSelection === 'Customer found through other' && (
                                        <motion.div
                                            key="other-input"
                                            initial={{ opacity: 0, height: 0 }}
                                            animate={{ opacity: 1, height: 'auto' }}
                                            exit={{ opacity: 0, height: 0 }}
                                            className="mt-4"
                                        >
                                            <label className="block text-sm font-bold text-gray-700 mb-2">Where did you hear about us?</label>
                                            <input
                                                type="text"
                                                name="referralCustom"
                                                value={formData.referralCustom || ''}
                                                onChange={handleInputChange}
                                                className="w-full bg-white/80 border border-gray-200 rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-500)]/50 transition-all font-medium"
                                                placeholder="e.g. Nextdoor, Flyer downstairs, etc."
                                            />
                                        </motion.div>
                                    )}
                                </AnimatePresence>

                            </div>

                            <div className="flex gap-4 mt-auto">
                                <button type="button" onClick={prevStep} className="flex-1 max-w-[120px] flex items-center justify-center gap-2 bg-white text-gray-700 border border-gray-200 px-6 py-4 rounded-xl font-bold text-lg hover:bg-gray-50 transition-colors">
                                    <ArrowLeft className="w-5 h-5" /> Back
                                </button>
                                <button
                                    type="submit"
                                    disabled={isLoading}
                                    className="flex-1 flex items-center justify-center gap-3 bg-[var(--color-primary-700)] disabled:bg-[var(--color-primary-400)] text-white px-8 py-4 rounded-xl font-bold text-lg hover:bg-[var(--color-primary-600)] transition-all shadow-lg active:scale-[0.98]"
                                >
                                    {isLoading ? (
                                        <>
                                            <Loader2 className="w-6 h-6 animate-spin" />
                                            <span>Submitting... Please Wait</span>
                                        </>
                                    ) : (
                                        <>
                                            {isCommercial ? 'Submit Contract Registration' : 'Submit Request'}
                                            <ArrowRight className="w-5 h-5" />
                                        </>
                                    )}
                                </button>
                            </div>
                        </motionElement.form>
                    )}

                </AnimatePresence>
            </div>

            {submitSuccess && (
                <SuccessModal
                    isCommercial={isCommercial}
                    onClose={() => {
                        setSubmitSuccess(false);
                        navigate('/');
                    }}
                />
            )}
        </div>
    );
}