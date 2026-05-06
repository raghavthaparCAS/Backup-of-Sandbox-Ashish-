import { api } from 'lwc';
import LightningModal from 'lightning/modal';

export default class AccountTeamsEditModal extends LightningModal {
    @api recordId;
    @api userName;

    get modalLabel() {
        return `Editing ${this.userName}`;
    }

    handleSuccess() {
        this.close('success');
    }

    handleCancel() {
        this.close('cancel');
    }

    handleSave() {
        const editForm = this.template.querySelector('lightning-record-edit-form');
        if (editForm) {
            editForm.submit();
        }
    }
}