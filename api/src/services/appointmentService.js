const emailService = require('./email-services.service');
const cermApiRepo = require('../repositories/http/cerm-api-http.repository');

const mapAppointmentToJobProfile = (appointment) => {
    const raw = appointment?.get ? appointment.get({ plain: true }) : appointment;

    const scheduledDate = raw.scheduledDate
        ? new Date(raw.scheduledDate).toISOString()
        : undefined;

    const servicesRequested =
        typeof raw.servicesRequested === 'string'
            ? JSON.parse(raw.servicesRequested)
            : (raw.servicesRequested ?? {});

    return {
        name: raw.name,
        email: raw.email,
        phone_number: raw.phoneNumber ?? '',
        address: raw.address ?? '',
        city: raw.city ?? '',
        state: raw.state ?? '',
        zip: raw.zip ?? '',
        services_requested: servicesRequested,
        ...(scheduledDate ? { scheduled_date: scheduledDate } : {}),
        description: raw.description ?? null,
        approved: Boolean(raw.approved),
        active: !Boolean(raw.is_archived),
        is_commercial: Boolean(raw.is_commercial),
        is_seen: Boolean(raw.is_seen),
        referral_info: raw.referral_info ?? null,
    };
};

const createAppointment = async (appointmentData) => {
    const createdJobProfile = await cermApiRepo.createJobProfile(
        mapAppointmentToJobProfile(appointmentData)
    );

    if (createdJobProfile) {
        await emailService.triggerAdminNotification(appointmentData);
        await emailService.triggerConfirmationEmail(appointmentData);
    }

    return createdJobProfile;
};

module.exports = {
    createAppointment,
};