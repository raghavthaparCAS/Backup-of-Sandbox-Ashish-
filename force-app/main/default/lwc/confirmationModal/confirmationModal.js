import { api } from 'lwc';

import LightningModal from 'lightning/modal';

export default class ConfirmationModal extends LightningModal {
    @api header;
    @api message;
    @api confirmLabel = 'Delete';

    handleConfirm() {
        this.close('confirm');
    }

    handleCancel() {
        this.close('cancel');
    }
}