import { LightningElement, api, wire, track } from 'lwc';
import { getRecord, getFieldValue } from 'lightning/uiRecordApi';
import USER_ID from '@salesforce/user/Id';
import USER_BRAND_FIELD from '@salesforce/schema/User.Brand__c';
import getActivities from '@salesforce/apex/ActivityController.getActivities';
import deleteActivity from '@salesforce/apex/ActivityController.deleteActivity';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import ConfirmationModal from 'c/confirmationModal';

const BRANDS = [
    { label: 'All', value: 'Lumerate' },
    { label: 'Zapyrus', value: 'Zapyrus' },
    { label: 'Zebricks', value: 'Zebricks' },
    { label: 'BioBackers', value: 'BioBackers' },
    { label: 'Labza', value: 'Labza' },
    { label: 'Zymewire', value: 'Zymewire' }
];

// Maps user-facing action type → modal title and edit field
const ACTION_CONFIG = {
    edit: { title: 'Edit', editField: null },
    editComments: { title: 'Edit Comments', editField: 'Description' },
    changeDate: { title: 'Change Date', editField: 'ActivityDate' },
    changeStatus: { title: 'Change Status', editField: 'Status' },
    changePriority: { title: 'Change Priority', editField: 'Priority' },
};

export default class BrandActivityManager extends LightningElement {

    @api recordId;

    @track activities = [];
    @track isLoading = true;
    @track showModal = false;
    @track modalObjectType = 'Task';

    // Edit modal state
    @track modalMode = 'create';
    @track editActivityId = null;
    @track editField = null;
    @track modalTitle = null;

    userBrand;
    selectedBrand;
    _dataLoaded = false;

    // ─── Fetch user brand via LDS ───

    @wire(getRecord, { recordId: USER_ID, fields: [USER_BRAND_FIELD] })
    wiredUser({ data, error }) {
        if (data) {
            this.userBrand = getFieldValue(data, USER_BRAND_FIELD);
            if (!this.selectedBrand) {
                this.selectedBrand = this.userBrand || 'Lumerate';
            }
            this._loadActivities();
        } else if (error) {
            console.error('Error loading user brand', error);
            this.selectedBrand = 'Lumerate';
            this._loadActivities();
        }
    }

    // ─── Brand pills ───

    get brandPills() {
        return BRANDS.map(b => ({
            ...b,
            pillClass: b.value === this.selectedBrand ? 'brand-pill brand-pill-active' : 'brand-pill'
        }));
    }

    handleBrandSelect(event) {
        this.selectedBrand = event.currentTarget.dataset.brand;
        this._loadActivities();
    }

    // ─── Data loading ───

    _loadActivities() {
        if (!this.recordId) return;

        this.isLoading = true;

        getActivities({
            recordId: this.recordId,
            brand: this.selectedBrand
        })
            .then(result => {
                this.activities = Array.isArray(result) ? result : [];
                this._dataLoaded = true;
            })
            .catch(error => {
                console.error('Error loading activities', error);
                this.activities = [];
                this._dataLoaded = true;
                this.dispatchEvent(new ShowToastEvent({
                    title: 'Error',
                    message: 'Failed to load activities',
                    variant: 'error'
                }));
            })
            .finally(() => {
                this.isLoading = false;
            });
    }

    get isAllBrandSelected() {
        return this.selectedBrand === 'Lumerate' || !this.selectedBrand;
    }

    // ─── Computed state ───

    get hasActivities() {
        return !this.isLoading && this.activities.length > 0;
    }

    get showEmptyState() {
        return !this.isLoading && this._dataLoaded && this.activities.length === 0;
    }

    // ─── Create actions ───

    openTaskModal() {
        this._openCreateModal('Task');
    }

    openEventModal() {
        this._openCreateModal('Event');
    }

    _openCreateModal(objectType) {
        this.modalMode = 'create';
        this.modalObjectType = objectType;
        this.editActivityId = null;
        this.editField = null;
        this.modalTitle = null;
        this.showModal = true;
    }

    closeModal() {
        this.showModal = false;
    }

    handleActivityCreated() {
        this.showModal = false;
        this._loadActivities();
    }

    handleActivitySaved() {
        this.showModal = false;
        this._loadActivities();
    }

    handleRefresh() {
        this._loadActivities();
    }

    // ─── Activity action (edit / delete) from timeline ───

    async handleActivityAction(event) {
        const { actionType, activityId, objectApiName, subject } = event.detail;

        if (actionType === 'delete') {
            await this._handleDelete(activityId, subject);
            return;
        }

        if (actionType === 'createFollowUpTask') {
            this._openCreateModal('Task');
            return;
        }

        if (actionType === 'createFollowUpEvent') {
            this._openCreateModal('Event');
            return;
        }

        // All edit-style actions open the modal
        const config = ACTION_CONFIG[actionType];
        if (!config) return;

        this.modalMode = 'edit';
        this.modalObjectType = objectApiName;
        this.editActivityId = activityId;
        this.editField = config.editField;
        this.modalTitle = config.title;
        this.showModal = true;
    }

    async _handleDelete(activityId, subject) {
        const result = await ConfirmationModal.open({
            size: 'small',
            header: 'Delete Activity',
            message: `Are you sure you want to delete "${subject || 'this activity'}"? This cannot be undone.`,
            confirmLabel: 'Delete'
        });

        if (result !== 'confirm') return;

        try {
            await deleteActivity({ activityId });
            this.dispatchEvent(new ShowToastEvent({
                title: 'Deleted',
                message: 'Activity deleted successfully.',
                variant: 'success'
            }));
            this._loadActivities();
        } catch (error) {
            this.dispatchEvent(new ShowToastEvent({
                title: 'Error',
                message: error?.body?.message || 'Failed to delete activity.',
                variant: 'error'
            }));
        }
    }
}