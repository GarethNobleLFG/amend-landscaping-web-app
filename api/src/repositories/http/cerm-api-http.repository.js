/* global fetch */
const CERM_API_BASE = process.env.CERM_API_URL || "http://cerm-api:8080";

async function createJobProfile(jobProfile) {
    try {
        if (!jobProfile?.name || !jobProfile?.email) {
            throw new Error("name and email are required fields");
        }

        const response = await fetch(`${CERM_API_BASE}/api/job-profiles/`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(jobProfile),
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`CERM API returned status ${response.status}: ${errorText}`);
        }

        const data = await response.json();
        console.log("Job profile created successfully:", data.id ?? data.message ?? "ok");
        return data;
    } catch (error) {
        console.error("Error creating job profile:", error);
        throw error;
    }
}

module.exports = {
    createJobProfile,
};