import { LightningElement, api, wire } from 'lwc';
import { getRecord, getFieldValue } from 'lightning/uiRecordApi';
import USER_ID from '@salesforce/user/Id';

import USER_BRAND_FIELD from '@salesforce/schema/User.Brand__c';

import BB_OWNER_FIELD from '@salesforce/schema/Account.BB_Account_Owner__c';
import LB_OWNER_FIELD from '@salesforce/schema/Account.LB_Account_Owner__c';
import ZP_OWNER_FIELD from '@salesforce/schema/Account.ZP_Account_Owner__c';
import ZW_OWNER_FIELD from '@salesforce/schema/Account.ZW_Account_Owner__c';
import ZB_OWNER_FIELD from '@salesforce/schema/Account.ZB_Account_Owner__c';

const FIELDS = [
    BB_OWNER_FIELD,
    LB_OWNER_FIELD,
    ZP_OWNER_FIELD,
    ZW_OWNER_FIELD,
    ZB_OWNER_FIELD
];

export default class BrandPresence extends LightningElement {
    @api recordId;

    hasOtherBrandOwners = false;
    showBB = false;
    showLB = false;
    showZP = false;
    showZW = false;
    showZB = false;

    currentUserBrand;
    accountData;

    @wire(getRecord, { recordId: USER_ID, fields: [USER_BRAND_FIELD] })
    wiredUser({ error, data }) {
        if (data) {
            this.currentUserBrand = getFieldValue(data, USER_BRAND_FIELD);
            this.evaluateVisibility();
        } else if (error) {
            console.error('Error loading user brand for Brand Presence component', error);
        }
    }

    @wire(getRecord, { recordId: '$recordId', fields: FIELDS })
    wiredAccount({ error, data }) {
        if (data) {
            this.accountData = data;
            this.evaluateVisibility();
        } else if (error) {
            console.error('Error loading account fields for Brand Presence component', error);
            this.hasOtherBrandOwners = false;
        }
    }

    evaluateVisibility() {
        if (!this.accountData) return;

        const bbOwner = getFieldValue(this.accountData, BB_OWNER_FIELD);
        const lbOwner = getFieldValue(this.accountData, LB_OWNER_FIELD);
        const zpOwner = getFieldValue(this.accountData, ZP_OWNER_FIELD);
        const zwOwner = getFieldValue(this.accountData, ZW_OWNER_FIELD);
        const zbOwner = getFieldValue(this.accountData, ZB_OWNER_FIELD);

        this.showBB = !!bbOwner && this.currentUserBrand !== 'BioBackers';
        this.showLB = !!lbOwner && this.currentUserBrand !== 'Labza';
        this.showZP = !!zpOwner && this.currentUserBrand !== 'Zapyrus';
        this.showZW = !!zwOwner && this.currentUserBrand !== 'Zymewire';
        this.showZB = !!zbOwner && this.currentUserBrand !== 'Zebricks';

        this.hasOtherBrandOwners = this.showBB || this.showLB || this.showZP || this.showZW || this.showZB;
    }
}