import { LightningElement, api, track } from 'lwc';
import { NavigationMixin } from 'lightning/navigation';
import currentUserId from '@salesforce/user/Id';

const ICON_MAP = {
    Task: 'standard:task',
    Event: 'standard:event',
    Email: 'standard:email'
};

const BRAND_COLORS = {
    Zymewire: 'brand-zymewire',
    Zapyrus: 'brand-zapyrus',
    Zebricks: 'brand-zebricks',
    Labza: 'brand-labza',
    BioBackers: 'brand-biobackers',
    Lumerate: 'brand-lumerate',
};

const MONTH_NAMES = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];

export default class BrandActivityItem extends NavigationMixin(LightningElement) {

    @api activity;
    @api showBrandBadge = false;
    @track isExpanded = false;

    // ─── Icon ───

    get iconName() {
        return ICON_MAP[this.activity?.activityType] || 'standard:task';
    }

    // ─── Chevron ───

    get chevronIcon() {
        return this.isExpanded ? 'utility:chevrondown' : 'utility:chevronright';
    }

    toggleExpand() {
        this.isExpanded = !this.isExpanded;
    }

    // ─── Container class ───

    get itemContainerClass() {
        const base = 'slds-grid slds-p-around_small item-row';
        return this.activity?.status === 'Overdue' ? `${base} item-overdue` : base;
    }

    // ─── Formatted date/time (time | date) ───

    get formattedDateTime() {
        if (!this.activity?.activityDate) return 'No date';

        const d = new Date(this.activity.activityDate);
        const datePart = `${MONTH_NAMES[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;

        // If we have a datetime, show time | date
        if (this.activity.activityDatetime) {
            const dt = new Date(this.activity.activityDatetime);
            const hours = dt.getHours();
            const minutes = dt.getMinutes();
            const ampm = hours >= 12 ? 'PM' : 'AM';
            const h = hours % 12 || 12;
            const m = String(minutes).padStart(2, '0');
            return `${h}:${m} ${ampm} | ${datePart}`;
        }

        return datePart;
    }

    // ─── Summary line ───

    get summaryLine() {
        const type = this.activity?.activityType;
        const ownerName = this.activity?.ownerName || 'Someone';
        const isCurrentUser = (this.activity?.ownerId === currentUserId) || this.activity?.isCurrentUser;
        const owner = isCurrentUser ? 'You' : ownerName;
        const who = this.activity?.whoName;

        if (type === 'Email') {
            return who ? `sent an email to ${who}` : 'sent an email';
        }

        const actLabel = type === 'Event' ? 'an event' : 'a task';

        if (this.activity?.status === 'Upcoming') {
            const verb = isCurrentUser ? 'have' : 'has';
            const baseType = type === 'Event' ? 'event' : 'task';
            return who
                ? `${owner} ${verb} an upcoming ${baseType} with ${who}`
                : `${owner} ${verb} an upcoming ${baseType}`;
        }

        return who
            ? `${owner} had ${actLabel} with ${who}`
            : `${owner} had ${actLabel}`;
    }

    // ─── Helpers ───

    get isEmail() {
        return this.activity?.activityType === 'Email';
    }

    get isTask() {
        return this.activity?.activityType === 'Task';
    }

    get isEvent() {
        return this.activity?.activityType === 'Event';
    }

    get mailtoFrom() {
        return `mailto:${this.activity?.fromAddress || ''}`;
    }

    get mailtoTo() {
        return `mailto:${this.activity?.toAddress || ''}`;
    }

    get hasWhoName() {
        return !!this.activity?.whoName && this.activity?.activityType !== 'Email';
    }

    // ─── Brand badge ───

    get shouldShowBrandBadge() {
        return this.showBrandBadge && this.activity?.brand;
    }

    get brandBadgeClass() {
        const base = 'slds-badge brand-badge';
        const colorClass = BRAND_COLORS[this.activity?.brand];
        return colorClass ? `${base} ${colorClass}` : base;
    }

    // ─── Priority ───

    get isHighPriority() {
        return this.isTask && this.activity?.priority === 'Must be done in 24h';
    }

    // ─── Context menu items ───

    get menuItems() {
        const items = [];
        if (!this.isEmail) {
            items.push({ value: 'edit', label: 'Edit', iconName: 'utility:edit', itemClass: '' });
            items.push({ value: 'editComments', label: 'Edit Comments', iconName: 'utility:comments', itemClass: '' });
            items.push({ value: 'changeDate', label: 'Change Date', iconName: 'utility:date_input', itemClass: '' });
        }

        if (this.isTask) {
            items.push({ value: 'changeStatus', label: 'Change Status', iconName: 'utility:check', itemClass: '' });
            items.push({ value: 'changePriority', label: 'Change Priority', iconName: 'utility:priority', itemClass: '' });
        }

        // Follow-ups available for all activities (like standard Salesforce)
        items.push({ value: 'createFollowUpTask', label: 'Create Follow-Up Task', iconName: 'utility:task', itemClass: '' });
        items.push({ value: 'createFollowUpEvent', label: 'Create Follow-Up Event', iconName: 'utility:event', itemClass: '' });


        // Delete available for all types (including Email)
        items.push({ value: 'delete', label: 'Delete', iconName: 'utility:delete', itemClass: 'menu-item-delete' });

        return items;
    }

    // ─── Menu interaction ───

    handleMenuClick(event) {
        // Stop the click from collapsing/expanding the item
        event.stopPropagation();
    }

    handleMenuSelect(event) {
        event.stopPropagation();
        const actionType = event.detail.value;

        this.dispatchEvent(new CustomEvent('activityaction', {
            detail: {
                actionType,
                activityId: this.activity?.id,
                objectApiName: this.activity?.activityType,
                subject: this.activity?.subject
            }
        }));
    }

    // ─── Navigate to record ───

    handleNavigate(event) {
        event.stopPropagation();
        if (!this.activity?.id) return;
        this[NavigationMixin.Navigate]({
            type: 'standard__recordPage',
            attributes: {
                recordId: this.activity.id,
                actionName: 'view'
            }
        });
    }
}