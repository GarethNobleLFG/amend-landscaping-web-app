import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ClipboardList, LayoutDashboard, ImageIcon, MessageSquare, Palette } from 'lucide-react';
import { useGetFeedback } from '../../hooks/feedbackHooks';
import { useNavigate } from 'react-router-dom';
import { LogOut, User, Wrench, Mail } from 'lucide-react';
import ServicesTab from '../../components/ServicesCard';

import ImageRegistryTab from '../../components/ImageRegistryTab';
import LandingImagesTab from '../../components/LandingImagesTab';
import TestimoniesTab from '../../components/TestimoniesTab';
import WebsiteThemeTab from '../../components/WebsiteThemeTab';
import SessionExpiredModal from '../../components/SessionExpiredModal';
import { useSessionExpired } from '../../hooks/useSessionExpired';
import FeedbackTab from '../../components/FeedbackTab';
import ContactsTab from '../../components/contactsTab';

const SECONDARY_TABS = [
    { id: 'feedback', icon: Mail, label: 'Feedback' },
    { id: 'contacts', icon: User, label: 'Contacts' },
    { id: 'services', icon: Wrench, label: 'Services' },
    { id: 'landing', icon: LayoutDashboard, label: 'Pages' },
    { id: 'testimonies', icon: MessageSquare, label: 'Testimonies' },
    { id: 'registry', icon: ImageIcon, label: 'Image Registry' },
    { id: 'website-theme', icon: Palette, label: 'Website Theme' },
];

const AdminDashboard = () => {
    const { isSessionExpiredOpen, closeSessionExpired } = useSessionExpired();
    const { feedback, fetchFeedback: fetchAllFeedback } = useGetFeedback();
    const [activeTab, setActiveTab] = useState('feedback');
    const navigate = useNavigate();

    useEffect(() => {
        closeSessionExpired();
    }, [closeSessionExpired]);

    useEffect(() => {
        fetchAllFeedback();
    }, [fetchAllFeedback]);

    useEffect(() => {
        const token = localStorage.getItem('token');
        const userStr = localStorage.getItem('user');

        let isAdmin = false;

        try {
            const user = userStr ? JSON.parse(userStr) : null;
            isAdmin = user?.admin === true;
        } catch (e) {
            console.error('Failed to parse user', e);
        }

        if (!token || !isAdmin) {
            navigate('/admin');
        }
    }, [navigate]);

    const unreadFeedbackCount = feedback.filter((f) => !f.is_read).length;
    const feedbackTab = SECONDARY_TABS[0];
    const FeedbackIcon = feedbackTab.icon;

    return (
        <div className="min-h-screen bg-[#F8FAFC]">
            {/* Top Navigation Bar */}
            <div className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-10">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between items-center h-16">
                        <div className="flex items-center gap-2 text-green-700">
                            <LayoutDashboard className="w-4 h-4 flex-shrink-0" />
                            <span className="font-bold text-xl tracking-tight">Admin Portal</span>
                        </div>
                        <button
                            onClick={() => {
                                localStorage.removeItem('token');
                                localStorage.removeItem('user');
                                navigate('/admin');
                            }}
                            className="flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-red-600 transition-colors"
                        >
                            <LogOut className="w-4 h-4" /> Sign Out
                        </button>
                    </div>
                </div>
            </div>

            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7">
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="relative z-0 mb-4"
                >
                    <h1 className="text-4xl font-bold text-gray-900 flex items-center gap-3">
                        Website Management
                    </h1>
                    <p className="mt-2 text-lg text-gray-600 max-w-2xl font-medium">
                        Centralized portal to manage your website.
                    </p>
                </motion.div>

                {/* Tabs */}
                <div className="relative z-20 flex items-center gap-x-1 md:gap-x-2 mb-6 border-b border-gray-200 pt-3 pb-2">
                    <button
                        type="button"
                        onClick={() => setActiveTab(feedbackTab.id)}
                        title={feedbackTab.label}
                        className={`px-2.5 py-2.5 rounded-lg flex items-center gap-2 transition-all relative shrink-0 whitespace-nowrap ${activeTab === feedbackTab.id
                            ? 'bg-green-50 text-green-700 shadow-sm'
                            : 'text-gray-400 hover:text-gray-600 hover:bg-gray-50'
                            }`}
                    >
                        <FeedbackIcon className="w-5 h-5" />
                        {unreadFeedbackCount > 0 && (
                            <span className="absolute -top-2 -right-2 z-30 flex h-5 min-w-5 pointer-events-none">
                                <span className="animate-ping absolute inset-0 z-0 rounded-full bg-red-400 opacity-75"></span>
                                <span className="relative z-10 inline-flex rounded-full h-5 min-w-5 px-1 bg-red-500 text-[11px] items-center justify-center text-white font-black leading-none">
                                    {unreadFeedbackCount}
                                </span>
                            </span>
                        )}
                        <span className="hidden xl:inline text-sm font-semibold">{feedbackTab.label}</span>
                    </button>

                    <div className="flex items-center gap-x-1 md:gap-x-2 overflow-x-auto py-1">
                        {SECONDARY_TABS.slice(1).map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveTab(tab.id)}
                                title={tab.label}
                                className={`px-2.5 py-2.5 rounded-lg flex items-center gap-2 transition-all relative whitespace-nowrap ${activeTab === tab.id
                                    ? 'bg-green-50 text-green-700 shadow-sm'
                                    : 'text-gray-400 hover:text-gray-600 hover:bg-gray-50'
                                    }`}
                            >
                                <tab.icon className="w-5 h-5" />
                                <span className="hidden xl:inline text-sm font-semibold">{tab.label}</span>
                            </button>
                        ))}
                    </div>
                </div>

                {activeTab === 'services' ? (
                    <ServicesTab />
                ) : activeTab === 'landing' ? (
                    <LandingImagesTab />
                ) : activeTab === 'registry' ? (
                    <ImageRegistryTab />
                ) : activeTab === 'testimonies' ? (
                    <TestimoniesTab />
                ) : activeTab === 'website-theme' ? (
                    <WebsiteThemeTab />
                ) : activeTab === 'contacts' ? (
                    <ContactsTab />
                ) : (
                    <FeedbackTab onRefresh={fetchAllFeedback} />
                )}
            </main>

            <SessionExpiredModal
                isOpen={isSessionExpiredOpen}
                onConfirm={() => {
                    closeSessionExpired();
                    navigate('/admin');
                }}
            />
        </div>
    );
};

export default AdminDashboard;