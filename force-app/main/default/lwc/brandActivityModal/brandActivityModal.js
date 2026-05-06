import { LightningElement, api } from 'lwc';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';

export default class BrandActivityModal extends LightningElement {

    // ─── Create-mode props ───
    @api recordId;
    @api objectApiName; // 'Task' or 'Event'
    @api userBrand;

    // ─── Edit-mode props ───
    @api mode = 'create';     // 'create' | 'edit'
    @api activityId;          // Id of the record to edit
    @api editField;           // null = full edit, 'Description' | 'ActivityDate' | 'Status' | 'Priority'
    @api modalTitle;          // User-visible title (e.g. 'Edit Comments')

    // ─── Mode computed getters ───

    get isCreateMode() {
        return this.mode === 'create';
    }

    get isEditMode() {
        return this.mode === 'edit';
    }

    get isFullEditMode() {
        return this.mode === 'edit' && !this.editField;
    }

    get isSingleFieldMode() {
        return this.mode === 'edit' && !!this.editField;
    }

    // ─── Object type helpers ───

    get isTask() {
        return this.objectApiName === 'Task';
    }

    get isEvent() {
        return this.objectApiName === 'Event';
    }

    get isWhoIdContext() {
        return this.recordId && (this.recordId.startsWith('003') || this.recordId.startsWith('00Q'));
    }

    // ─── Dynamic header ───

    get headerTitle() {
        if (this.modalTitle) return this.modalTitle;
        if (this.isCreateMode) return this.isTask ? 'New Task' : 'New Event';
        return 'Edit';
    }

    get headerIcon() {
        return this.isTask ? 'standard:task' : 'standard:event';
    }

    // ─── Single-field visibility getters ───

    get showDescriptionField() {
        return this.editField === 'Description';
    }

    get showActivityDateField() {
        return this.editField === 'ActivityDate';
    }

    get showStatusField() {
        return this.editField === 'Status';
    }

    get showPriorityField() {
        return this.editField === 'Priority';
    }

    // ─── Create-mode form submit ───

    handleSubmit(event) {
        event.preventDefault();
        const fields = event.detail.fields;

        // Auto-set brand and linkage
        if (this.isWhoIdContext) {
            fields.WhoId = this.recordId;
            // Clear WhatId just in case
            fields.WhatId = null;
        } else {
            fields.WhatId = this.recordId;
            // Clear WhoId just in case
            fields.WhoId = null;
        }
        
        fields.Activity_Brand__c = this.userBrand;

        this.template.querySelector('lightning-record-edit-form').submit(fields);
    }

    // ─── Create-mode: save button ───

    handleSave() {
        const form = this.template.querySelector('lightning-record-edit-form');
        if (form) {
            form.submit();
        }
    }

    // ─── Create success ───

    handleSuccess() {
        this.dispatchEvent(new ShowToastEvent({
            title: 'Success',
            message: `${this.isTask ? 'Task' : 'Event'} created successfully`,
            variant: 'success'
        }));
        this.dispatchEvent(new CustomEvent('activitycreated'));
        this.dispatchEvent(new CustomEvent('close'));
    }

    // ─── Edit success ───

    handleEditSuccess() {
        this.dispatchEvent(new ShowToastEvent({
            title: 'Success',
            message: 'Activity updated successfully',
            variant: 'success'
        }));
        this.dispatchEvent(new CustomEvent('activitysaved'));
        this.dispatchEvent(new CustomEvent('close'));
    }

    // ─── Error ───

    handleError(event) {
        this.dispatchEvent(new ShowToastEvent({
            title: 'Error',
            message: event.detail?.message || 'An error occurred',
            variant: 'error'
        }));
    }

    // ─── Close ───

    handleClose() {
        this.dispatchEvent(new CustomEvent('close'));
    }
}