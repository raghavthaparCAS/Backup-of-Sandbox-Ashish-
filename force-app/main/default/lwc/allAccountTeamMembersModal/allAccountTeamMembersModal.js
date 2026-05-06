import { api, track } from 'lwc';

import LightningModal from 'lightning/modal';

const BRANDS = ['Zymewire', 'Zapyrus', 'Zebricks', 'BioBackers', 'Labza'];

export default class AllAccountTeamMembersModal extends LightningModal {
    @api accountTeam = [];

    @track allSections = BRANDS;

    get teams() {
        let allMembers = BRANDS.reduce((acc, brand) => {
            let filteredTeam = this.accountTeam.filter(atm =>
                atm.userRole.toLowerCase().includes(brand.toLowerCase())
            );

            acc[brand.toLowerCase()] = {
                label: brand,
                team: filteredTeam,
                size: filteredTeam.length
            };
            return acc;
        }, {})

        return Object.keys(allMembers).map(brand => {
            return {
                brandName: allMembers[brand].label,
                accordionLabel: `${allMembers[brand].label} Team (${allMembers[brand].size})`,
                brandCount: allMembers[brand].size,
                brandTeam: allMembers[brand].team,
                id: allMembers[brand].label
            }
        });
    }
}