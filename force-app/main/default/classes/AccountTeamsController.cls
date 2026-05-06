public with sharing class AccountTeamsController {
    
    @AuraEnabled(cacheable=true)
    public static AccountTeamsWrapper getBrandAccountTeam(String recordId){
        User runningUser = [SELECT Id, Brand__c FROM User WHERE Id = :UserInfo.getUserId()];

        // Get all account team members
        List<AccountTeamMember> accountTeamMembers = [
            SELECT 
                Id, Account.Name, UserId, User.Name, TeamMemberRole 
            FROM AccountTeamMember
            WHERE 
                AccountId =: recordId
            ];

        if(accountTeamMembers.isEmpty()){
            return new AccountTeamsWrapper();
        }

        List<Member> memberList = new List<Member>();
        for(AccountTeamMember atm : accountTeamMembers){
            memberList.add(new Member(atm));
        }

        return new AccountTeamsWrapper(memberList, runningUser.Brand__c);
    }

    @AuraEnabled
    public static void deleteAccountTeamMember(String accountTeamMemberId){

        if(accountTeamMemberId == null || accountTeamMemberId == ''){
            throw new AuraHandledException('Account Team Member Id cannot be empty');
        }

        try{
            delete new AccountTeamMember(Id = accountTeamMemberId);
        }
        catch(Exception e){
            throw new AuraHandledException(e.getMessage());
        }
    }

    /*
    SEARCH USERS BY BRAND
    Returns active users matching the running user's brand and optional search text
    */
    @AuraEnabled
    public static List<User> searchBrandUsers(String brand, String searchText){

        if(String.isBlank(searchText)){
            return [
                SELECT Id, Name
                FROM User
                WHERE IsActive = true
                AND UserType = 'Standard'
                AND Brand__c = :brand
                ORDER BY Name
                LIMIT 20
            ];
        }

        String searchPattern = '%' + searchText + '%';

        return [
            SELECT Id, Name
            FROM User
            WHERE Brand__c = :brand
            AND IsActive = true
            AND UserType = 'Standard'
            AND Name LIKE :searchPattern
            ORDER BY Name
            LIMIT 20
        ];
    }

    /*
    GET TEAM ROLES FILTERED BY BRAND
    Returns picklist values for TeamMemberRole that start with the given brand name
    */
    @AuraEnabled(cacheable=true)
    public static List<String> getTeamRoles(String brand){

        List<String> roles = new List<String>();

        Schema.DescribeFieldResult fieldResult =
            AccountTeamMember.TeamMemberRole.getDescribe();

        for(Schema.PicklistEntry entry : fieldResult.getPicklistValues()){
            if(entry.isActive()){
                String roleValue = entry.getValue();
                // Filter roles that start with the brand name
                if(String.isNotBlank(brand) && roleValue.startsWithIgnoreCase(brand)){
                    roles.add(roleValue);
                }
            }
        }

        return roles;
    }

    /*
    SEARCH TEAM ROLES BY BRAND AND SEARCH TEXT
    Returns picklist values filtered by brand prefix and optional search string
    */
    @AuraEnabled
    public static List<String> searchTeamRoles(String brand, String searchText){

        List<String> allRoles = getTeamRoles(brand);

        if(String.isBlank(searchText)){
            return allRoles;
        }

        List<String> filtered = new List<String>();
        String lowerSearch = searchText.toLowerCase();

        for(String role : allRoles){
            if(role.toLowerCase().contains(lowerSearch)){
                filtered.add(role);
            }
        }

        return filtered;
    }

    /*
    CREATE ACCOUNT TEAM MEMBER
    */
    @AuraEnabled
    public static void createAccountTeamMember(
        Id accountId,
        Id userId,
        String teamRole,
        String accountAccess,
        String opportunityAccess,
        String caseAccess
    ){
        try{
            AccountTeamMember atm = new AccountTeamMember();

            atm.AccountId = accountId;
            atm.UserId = userId;
            atm.TeamMemberRole = teamRole;
            atm.AccountAccessLevel = accountAccess;
            atm.OpportunityAccessLevel = opportunityAccess;
            atm.CaseAccessLevel = caseAccess;

            insert atm;
        }
        catch(Exception e){
            throw new AuraHandledException(e.getMessage());
        }
    }

    // ----------- Wrapper Classes -----------

    public class Member{
        @AuraEnabled
        public String accountUserId;
        @AuraEnabled
        public String userName;
        @AuraEnabled
        public String userId;
        @AuraEnabled
        public String userRole;

        public Member(){}

        public Member(AccountTeamMember atm){
            this.accountUserId = atm.Id;
            this.userName = atm.User.Name;
            this.userId = atm.UserId;
            this.userRole = atm.TeamMemberRole;
        }
    }

    public class AccountTeamsWrapper{
        @AuraEnabled
        public String userBrand;
        @AuraEnabled
        public List<Member> accountTeamMembers;

        public AccountTeamsWrapper(){}

        public AccountTeamsWrapper(List<Member> atms, String userBrand){
            this.userBrand = userBrand;
            this.accountTeamMembers = atms;
        }
    }
   
}