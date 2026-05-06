import { api, track } from 'lwc';
import LightningModal from 'lightning/modal';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';

import searchBrandUsers from '@salesforce/apex/AccountTeamsController.searchBrandUsers';
import searchTeamRoles from '@salesforce/apex/AccountTeamsController.searchTeamRoles';
import createAccountTeamMember from '@salesforce/apex/AccountTeamsController.createAccountTeamMember';

export default class AddAccountTeamMemberModal extends LightningModal {

    @api recordId;
    @api brand;

    // User lookup
    @track userResults = [];
    selectedUserId;
    selectedUserName = '';
    userSearchTerm = '';
    showUserDropdown = false;
    isUserLoading = false;

    // Role lookup
    @track roleResults = [];
    selectedRole = '';
    roleSearchTerm = '';
    showRoleDropdown = false;
    isRoleLoading = false;

    // Access levels
    accountAccess = 'Read';
    opportunityAccess = 'Read';
    caseAccess = 'None';

    // Validation
    userError = '';
    roleError = '';

    // Debounce timers
    _userDebounce;
    _roleDebounce;

    accountAccessOptions = [
        { label: 'Read Only', value: 'Read' },
        { label: 'Read/Write', value: 'Edit' }
    ];

    opportunityAccessOptions = [
        { label: 'Read Only', value: 'Read' },
        { label: 'Read/Write', value: 'Edit' },
        { label: 'Private', value: 'None' }
    ];

    caseAccessOptions = [
        { label: 'Read Only', value: 'Read' },
        { label: 'Read/Write', value: 'Edit' },
        { label: 'Private', value: 'None' }
    ];

    // ----------- Getters -----------

    get isUserSelected() {
        return !!this.selectedUserId;
    }

    get isRoleSelected() {
        return !!this.selectedRole;
    }

    get isSaveDisabled() {
        return !this.selectedUserId || !this.selectedRole;
    }

    // ----------- User Search -----------

    handleUserSearchInput(event) {
        const searchText = event.target.value;
        this.userSearchTerm = searchText;
        this.userError = '';

        clearTimeout(this._userDebounce);
        this._userDebounce = setTimeout(() => {
            this.fetchUsers(searchText);
        }, 300);
    }

    handleUserFocus() {
        // Load initial results on focus
        if (this.userResults.length === 0 && !this.selectedUserId) {
            this.fetchUsers('');
        } else if (!this.selectedUserId) {
            this.showUserDropdown = true;
        }
    }

    async fetchUsers(searchText) {
        this.isUserLoading = true;
        this.showUserDropdown = true;

        try {
            const result = await searchBrandUsers({
                brand: this.brand,
                searchText: searchText
            });
            this.userResults = result.map(user => ({
                id: user.Id,
                name: user.Name
            }));
        } catch (error) {
            console.error('Error searching users:', error);
            this.userResults = [];
        } finally {
            this.isUserLoading = false;
        }
    }

    selectUser(event) {
        const userId = event.currentTarget.dataset.id;
        const userName = event.currentTarget.dataset.name;

        this.selectedUserId = userId;
        this.selectedUserName = userName;
        this.userSearchTerm = '';
        this.showUserDropdown = false;
        this.userResults = [];
        this.userError = '';
    }

    clearUser() {
        this.selectedUserId = null;
        this.selectedUserName = '';
        this.userSearchTerm = '';
        this.userResults = [];
        this.showUserDropdown = false;
    }

    handleUserBlur() {
        // Delay to allow click events on dropdown items
        // eslint-disable-next-line @lwc/lwc/no-async-operation
        setTimeout(() => {
            this.showUserDropdown = false;
        }, 250);
    }

    // ----------- Role Search -----------

    handleRoleSearchInput(event) {
        const searchText = event.target.value;
        this.roleSearchTerm = searchText;
        this.roleError = '';

        clearTimeout(this._roleDebounce);
        this._roleDebounce = setTimeout(() => {
            this.fetchRoles(searchText);
        }, 300);
    }

    handleRoleFocus() {
        if (this.roleResults.length === 0 && !this.selectedRole) {
            this.fetchRoles('');
        } else if (!this.selectedRole) {
            this.showRoleDropdown = true;
        }
    }

    async fetchRoles(searchText) {
        this.isRoleLoading = true;
        this.showRoleDropdown = true;

        try {
            const result = await searchTeamRoles({
                brand: this.brand,
                searchText: searchText
            });
            this.roleResults = result.map(role => ({
                label: role,
                value: role
            }));
        } catch (error) {
            console.error('Error searching roles:', error);
            this.roleResults = [];
        } finally {
            this.isRoleLoading = false;
        }
    }

    selectRole(event) {
        const role = event.currentTarget.dataset.value;

        this.selectedRole = role;
        this.roleSearchTerm = '';
        this.showRoleDropdown = false;
        this.roleResults = [];
        this.roleError = '';
    }

    clearRole() {
        this.selectedRole = '';
        this.roleSearchTerm = '';
        this.roleResults = [];
        this.showRoleDropdown = false;
    }

    handleRoleBlur() {
        // eslint-disable-next-line @lwc/lwc/no-async-operation
        setTimeout(() => {
            this.showRoleDropdown = false;
        }, 250);
    }

    // ----------- Access Handlers -----------

    handleAccountAccess(event) {
        this.accountAccess = event.detail.value;
    }

    handleOpportunityAccess(event) {
        this.opportunityAccess = event.detail.value;
    }

    handleCaseAccess(event) {
        this.caseAccess = event.detail.value;
    }

    // ----------- Save / Cancel -----------

    validate() {
        let isValid = true;

        if (!this.selectedUserId) {
            this.userError = 'Please select a user';
            isValid = false;
        }

        if (!this.selectedRole) {
            this.roleError = 'Please select a team role';
            isValid = false;
        }

        return isValid;
    }

    async handleSave() {

        if (!this.validate()) {
            return;
        }

        try {
            await createAccountTeamMember({
                accountId: this.recordId,
                userId: this.selectedUserId,
                teamRole: this.selectedRole,
                accountAccess: this.accountAccess,
                opportunityAccess: this.opportunityAccess,
                caseAccess: this.caseAccess
            });

            this.dispatchEvent(
                new ShowToastEvent({
                    title: 'Success!',
                    message: `${this.selectedUserName} has been added to the Account Team.`,
                    variant: 'success'
                })
            );

            this.close('success');
        } catch (error) {
            console.error('Error creating ATM:', error);
            this.dispatchEvent(
                new ShowToastEvent({
                    title: 'Error!',
                    message: error?.body?.message || 'Failed to add Account Team Member. Contact your System Administrator.',
                    variant: 'error'
                })
            );
        }
    }

    handleCancel() {
        this.close('cancel');
    }
}