import { LightningElement, wire, api, track } from 'lwc';

// Apex Methods
import getBrandAccountTeam from '@salesforce/apex/AccountTeamsController.getBrandAccountTeam';
import deleteAccountTeamMember from '@salesforce/apex/AccountTeamsController.deleteAccountTeamMember';

// Modal Components
import allAccountTeamMembersModal from 'c/allAccountTeamMembersModal';
import accountTeamsEditModal from 'c/accountTeamsEditModal';
import confirmationModal from 'c/confirmationModal';
import addAccountTeamMemberModal from 'c/addAccountTeamMemberModal';

// LWC Modules
import { ShowToastEvent } from "lightning/platformShowToastEvent";
import { NavigationMixin } from 'lightning/navigation';
import { refreshApex } from '@salesforce/apex';

export default class AccountTeams extends NavigationMixin(LightningElement) {
    // Public Variables
    @api recordId;

    // Track Variables
    @track wiredAccountTeams = [];
    @track brandAccountTeam = [];
    @track accountTeam = [];

    userBrand = '';
    modalResult = 'unset';
    showSpinner = false;

    // ----------- Getters -----------
    get accountTeamSize() {
        return this.brandAccountTeam?.length;
    }

    // ----------- Wire Methods -----------
    @wire(getBrandAccountTeam, { recordId: '$recordId' })
    handleWiredData(result) {
        this.wiredAccountTeams = result;
        const { data, error } = result
        if (data) {
            this.setData(data);
        }
        else if (error) {
            console.error(`Error fetching Account Teams. Message - ${error.message}`);
            console.log(error)
            this.sendToastNotification("Error fetching Account Teams!", `There was an error fetching account teams. Contact your System Administrator for assistance.`, `error`);
        }
    }
    // ------------------------------------

    // Sets data variables
    setData(data) {
        console.log(data);
        this.userBrand = data?.userBrand;
        this.brandAccountTeam = this.userBrand !== 'Lumerate' ? data?.accountTeamMembers?.filter(atm => atm.userRole.includes(this.userBrand)) : data?.accountTeamMembers;
        this.accountTeam = data?.accountTeamMembers;
    }

    // handleAddTeamMember() {
    //     const defaultValues = encodeDefaultFieldValues({
    //         AccountId: this.recordId
    //     });

    //     this[NavigationMixin.Navigate]({
    //         type: 'standard__objectPage',
    //         attributes: {
    //             objectApiName: 'AccountTeamMember',
    //             actionName: 'new'
    //         },
    //         state: {
    //             defaultFieldValues: defaultValues
    //         }
    //     });
    // }

    async handleAddTeamMember() {

        const result = await addAccountTeamMemberModal.open({
            size: 'small',
            description: 'Add Account Team Member',
            recordId: this.recordId,
            brand: this.userBrand
        });

        if (result === 'success') {
            refreshApex(this.wiredAccountTeams);
        }

    }






    // handleMemberEdit(event) {
    //     // Retrieve the specific AccountTeamMember ID from the clicked button
    //     const teamMemberId = event.target.dataset.id;

    //     this[NavigationMixin.Navigate]({
    //         type: 'standard__recordPage',
    //         attributes: {
    //             recordId: teamMemberId,
    //             objectApiName: 'AccountTeamMember',
    //             actionName: 'edit'
    //         }
    //     });
    //     refreshApex(this.wiredAccountTeams);
    // }

    // Redirects to the account team member edit record page 
    async handleMemberEdit(event) {
        this.showSpinner = true;
        // 1. Grab the ID from the button click
        const teamMemberId = event.target.dataset.id;
        const memberName = event.target.dataset.name;

        // 2. Open the modal and wait for the user to finish
        const result = await accountTeamsEditModal.open({
            size: 'small',
            description: 'Edit Account Team Member',
            recordId: teamMemberId,
            userName: memberName
        });

        // 3. If the form saved successfully, refresh the grid
        if (result === 'success') {
            refreshApex(this.wiredAccountTeams);
        }

        this.showSpinner = false;
    }

    handleMemberClick(event) {
        const memberId = event.currentTarget.dataset.id;
        this[NavigationMixin.Navigate]({
            type: 'standard__recordPage',
            attributes: {
                recordId: memberId,
                objectApiName: 'AccountTeamMember',
                actionName: 'view'
            }
        });
    }

    async openTeamsModal() {
        const result = await allAccountTeamMembersModal.open({
            size: 'medium',
            description: 'View All Account Team Members',
            accountTeam: this.accountTeam
        });
    }

    // Sends a toast notification to the user
    sendToastNotification(title, message, variant) {
        const toast = new ShowToastEvent({
            title: title,
            message: message,
            variant: variant
        })
        this.dispatchEvent(toast);
    }

    handleMemberDelete(memberId) {
        this.showSpinner = true;

        deleteAccountTeamMember({ accountTeamMemberId: memberId })
            .then(() => {
                this.sendToastNotification(
                    "Success!",
                    "Account Team Member has been deleted successfully",
                    "success"
                );
                // Returning the refreshApex promise to keep the chain clean
                return refreshApex(this.wiredAccountTeams);
            })
            .catch((error) => {
                console.error('Delete Error:', error);
                this.sendToastNotification(
                    "Error!",
                    "Failed to delete Account Team Member. Contact Administrator for further assistance.",
                    "error"
                );
            })
            .finally(() => {
                this.showSpinner = false;
            })
    }

    async openConfirmationModal(event) {
        const memberId = event.currentTarget.dataset.id;
        const memberName = this.accountTeam.filter(atm => atm.accountUserId === memberId)[0].userName;

        const result = await confirmationModal.open({
            size: 'small',
            header: 'Confirm Delete',
            message: `Are you sure you want to delete ${memberName} from the Account Team?`
        })

        if (result == 'confirm') {
            this.handleMemberDelete(memberId);
        }
    }

}