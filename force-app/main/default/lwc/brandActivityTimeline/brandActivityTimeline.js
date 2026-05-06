import { LightningElement, api, track } from 'lwc';

const ITEMS_PER_MONTH = 5;

const MONTH_NAMES = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
];

export default class BrandActivityTimeline extends LightningElement {

    @api showBrandBadge = false;

    @api
    set activities(value) {
        this._activities = Array.isArray(value) ? value : [];
        this.expandedMonths = {};
        this._computeSections();
    }
    get activities() {
        return this._activities;
    }

    @track _activities = [];
    @track expandedMonths = {};

    // Both sections open by default
    activeSections = ['upcoming', 'past'];

    // Computed sections
    @track upcomingAndOverdueList = [];
    @track pastActivities = [];

    // ─── Section computation ───

    _computeSections() {
        const todayStr = new Date().toISOString().split('T')[0];

        // Upcoming & Overdue: not completed, date >= today OR overdue OR no date
        this.upcomingAndOverdueList = this._activities
            .filter(a => a.status === 'Overdue' || (a.status === 'Upcoming' && (!a.activityDate || a.activityDate >= todayStr)))
            .sort((a, b) => {
                // Overdue first, then by date ascending
                if (a.status === 'Overdue' && b.status !== 'Overdue') return -1;
                if (a.status !== 'Overdue' && b.status === 'Overdue') return 1;
                if (!a.activityDate) return 1;
                if (!b.activityDate) return -1;
                return a.activityDate < b.activityDate ? -1 : a.activityDate > b.activityDate ? 1 : 0;
            });

        // Past: completed OR past-dated upcoming
        this.pastActivities = this._activities
            .filter(a => {
                if (a.status === 'Completed') return true;
                if (a.status === 'Upcoming' && a.activityDate < todayStr) return true;
                return false;
            })
            .sort((a, b) => {
                if (!a.activityDate) return 1;
                if (!b.activityDate) return -1;
                return b.activityDate < a.activityDate ? -1 : b.activityDate > a.activityDate ? 1 : 0;
            });
    }

    // ─── Counts & labels ───

    get upcomingLabel() {
        const count = this.upcomingAndOverdueList.length;
        return `Upcoming & Overdue (${count})`;
    }

    get pastLabel() {
        const count = this.pastActivities.length;
        return `Past Activity (${count})`;
    }

    get hasUpcomingOrOverdue() {
        return this.upcomingAndOverdueList.length > 0;
    }

    get noUpcomingOrOverdue() {
        return this.upcomingAndOverdueList.length === 0;
    }

    get hasPast() {
        return this.pastActivities.length > 0;
    }

    get noPast() {
        return !this.hasPast;
    }

    // ─── Month grouping for Past ───

    get monthGroups() {
        const groups = {};
        const order = [];

        this.pastActivities.forEach(a => {
            let key, label;

            if (a.activityDate) {
                const d = new Date(a.activityDate);
                const month = d.getMonth();
                const year = d.getFullYear();
                key = `${year}-${String(month).padStart(2, '0')}`;
                label = `${MONTH_NAMES[month]} ${year}`;
            } else {
                key = 'no-date';
                label = 'No Date';
            }

            if (!groups[key]) {
                groups[key] = { key, label, items: [], totalCount: 0 };
                order.push(key);
            }
            groups[key].items.push(a);
            groups[key].totalCount++;
        });

        return order.map(key => {
            const g = groups[key];
            const isExpanded = !!this.expandedMonths[key];
            const limit = isExpanded ? g.items.length : ITEMS_PER_MONTH;

            return {
                key: g.key,
                label: g.label,
                totalCount: g.totalCount,
                visibleItems: g.items.slice(0, limit),
                hasMore: !isExpanded && g.items.length > ITEMS_PER_MONTH,
                remainingCount: g.items.length - ITEMS_PER_MONTH
            };
        });
    }

    // ─── View More ───

    handleViewMore(event) {
        const monthKey = event.currentTarget.dataset.month;
        this.expandedMonths = { ...this.expandedMonths, [monthKey]: true };
    }

    // ─── Relay activity action events upward ───

    handleActivityAction(event) {
        // Stop the original event just to be extremely safe, though our bubbles=false fix in child should suffice.
        event.stopPropagation();
        
        // Re-dispatch to parent (brandActivityManager)
        this.dispatchEvent(new CustomEvent('activityaction', {
            detail: event.detail
        }));
    }
}