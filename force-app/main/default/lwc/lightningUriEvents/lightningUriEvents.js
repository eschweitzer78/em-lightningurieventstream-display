import { LightningElement, track } from 'lwc';
import getEvents from '@salesforce/apex/LightningUriEventController.getEvents';

export default class LightningUriEvents extends LightningElement {
    @track rows = [];
    @track error = false;
    @track errorMessage = '';

    // HTML input type="date" uses yyyy-MM-dd in local time
    startDate;
    endDate;

    columns = [
        { label: 'Event Date', fieldName: 'eventDate', type: 'date', typeAttributes: { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false } },
        { label: 'Record Id', fieldName: 'recordId', type: 'text' },
        { label: 'User', fieldName: 'userUrl', type: 'url', typeAttributes: { label: { fieldName: 'userName' }, target: '_blank' } },
        { label: 'Operation', fieldName: 'operation', type: 'text' }
    ];

    connectedCallback() {
        // On first load, default to last 7 days (handled by Apex if no dates provided)
        this.loadEvents();
    }

    handleStartDateChange(event) {
        this.startDate = event.target.value; // yyyy-MM-dd
    }

    handleEndDateChange(event) {
        this.endDate = event.target.value; // yyyy-MM-dd
    }

    // Convert yyyy-MM-dd to DateTime strings that Apex can parse
    // We will pass as ISO strings so the platform converts to Datetime
    toStartDateTime(dateStr) {
        if (!dateStr) return null;
        // Start of day local -> convert to Z (UTC) to avoid ambiguity; platform will parse
        const d = new Date(dateStr + 'T00:00:00');
        return d.toISOString();
    }

    toEndDateTime(dateStr) {
        if (!dateStr) return null;
        // End of day local
        const d = new Date(dateStr + 'T23:59:59');
        return d.toISOString();
    }

    async loadEvents() {
        this.error = false;
        this.errorMessage = '';

        const startParam = this.toStartDateTime(this.startDate);
        const endParam = this.toEndDateTime(this.endDate);

        try {
            const data = await getEvents({
                startDateTime: startParam,
                endDateTime: endParam,
                limitSize: 1000
            });

            // add key for datatable
            this.rows = (data || []).map((row, idx) => ({
                key: row.eventDate ? row.eventDate + '-' + idx : String(idx),
                eventDate: row.eventDate,
                recordId: row.recordId,
                userId: row.userId,
                userName: row.username,
                userUrl: '/' + row.userId,
                operation: row.operation
            }));
        } catch (e) {
            this.error = true;
            this.errorMessage = this.normalizeError(e);
            this.rows = [];
        }
    }

    normalizeError(e) {
        if (!e) return 'Unknown error';
        if (Array.isArray(e.body)) {
            return e.body.map(err => err.message).join(', ');
        } else if (e.body && typeof e.body.message === 'string') {
            return e.body.message;
        } else if (typeof e.message === 'string') {
            return e.message;
        }
        try {
            return JSON.stringify(e);
        } catch {
            return 'Unknown error';
        }
    }
}
