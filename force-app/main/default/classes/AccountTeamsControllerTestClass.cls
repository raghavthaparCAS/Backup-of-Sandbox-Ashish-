@isTest
public class AccountTeamsControllerTestClass {
    @testSetup 
    static void createdata(){
        //Require ProfileId
        Profile pf = [SELECT Id from Profile WHERE Name = 'System Administrator' LIMIT 1];
        
        //Creating User
        User user = new User(
        FirstName = 'Test', LastName = 'User', Email = 'testuser@test.com', Username = 'testuser' + System.currentTimeMillis() + '@test.com', Alias= 'tuser', TimeZoneSidKey = 'Asia/Kolkata', LocaleSidKey = 'en_US', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US', ProfileId = pf.id, Brand__c = 'Zymewire');
        insert user;
        
        //Creating Account
        Account acc = new Account(Name = 'Test Account');
        insert acc;
        
        //Creating ATM
        AccountTeamMember atm = new AccountTeamMember(
        UserId = user.Id, AccountId = acc.Id, TeamMemberRole = 'Sales Rep');
        insert atm;
    }
    
    //Checking for getBrandAccountTeam
    @isTest
    static void testgetBrandAccountTeam(){
        Account acc = [SELECT Id FROM Account LIMIT 1];
        Test.startTest();
        AccountTeamsController.AccountTeamsWrapper result = AccountTeamsController.getBrandAccountTeam(acc.Id);
        Test.stopTest();
        System.assertNotEquals(null, result);
        System.assertEquals(1, result.accountTeamMembers.size());
    }
    
    //Checking for getBrandAccountTeam with no member
    @isTest
    static void testgetBrandAccountTeamNoMember(){
        Account acc = new Account(Name = 'Empty');
        insert acc;
        Test.startTest();
        AccountTeamsController.AccountTeamsWrapper result = AccountTeamsController.getBrandAccountTeam(acc.Id);
        Test.stopTest();
        System.assertNotEquals(null, result);
        System.assertEquals(null, result.accountTeamMembers);
    }

    //Checking for deleteAccountTeamMember
    @isTest
    static void testdeleteAccountTeamMember(){
        AccountTeamMember atm = [SELECT Id FROM AccountTeamMember LIMIT 1];
        Test.startTest();
        AccountTeamsController.deleteAccountTeamMember(atm.Id);
        Test.stopTest();
        List<AccountTeamMember> result = [SELECT Id FROM AccountTeamMember WHERE Id=:atm.Id];
        System.assertEquals(0, result.size());
    }
    
    //Checking for ExceptionCase
    @isTest
    static void testdeleteAccountTeamMemberexception(){
        Test.startTest();
        try{
            AccountTeamsController.deleteAccountTeamMember(null);
            System.assert(false, 'Exception not thrown');
        } catch (Exception e){
            System.debug('Error message: ' + e.getMessage());
            System.assert(true);
        }
        Test.stopTest();
    }
    
    //Checking for ExceptionCase 2
    @isTest
    static void testdeleteAccountTeamMemberexception2(){
        Test.startTest();
       try{
           AccountTeamsController.deleteAccountTeamMember('');
           System.assert(false, 'Exception not thrown');
       } catch (Exception e){
           System.assert(true);     
       }
    	Test.stopTest();
	}
    
    //Checking for invalid id
    @isTest
    static void testdeleteAccountTeamMemberInvalidId(){
        Test.startTest();
        try{
            AccountTeamsController.deleteAccountTeamMember('01000000000000AAA');
            System.assert(false, 'Exception not thrown');
        } catch (Exception e){
            System.assert(true);
        }
        Test.stopTest();
    }

    // ----------- New Method Tests -----------

    //Checking searchBrandUsers with blank search
    @isTest
    static void testSearchBrandUsersBlank(){
        Test.startTest();
        List<User> result = AccountTeamsController.searchBrandUsers('Zymewire', '');
        Test.stopTest();
        // Should return active standard users with Brand = Zymewire
        System.assertNotEquals(null, result);
    }

    //Checking searchBrandUsers with search text
    @isTest
    static void testSearchBrandUsersWithText(){
        Test.startTest();
        List<User> result = AccountTeamsController.searchBrandUsers('Zymewire', 'Test');
        Test.stopTest();
        System.assertNotEquals(null, result);
        // Our test user 'Test User' with brand Zymewire should appear
        System.assert(result.size() >= 1, 'Should find at least 1 user matching Test');
    }

    //Checking searchBrandUsers with no match
    @isTest
    static void testSearchBrandUsersNoMatch(){
        Test.startTest();
        List<User> result = AccountTeamsController.searchBrandUsers('Zymewire', 'ZZZZNOTEXIST');
        Test.stopTest();
        System.assertEquals(0, result.size());
    }

    //Checking getTeamRoles with brand filter
    @isTest
    static void testGetTeamRoles(){
        Test.startTest();
        List<String> result = AccountTeamsController.getTeamRoles('Zymewire');
        Test.stopTest();
        System.assertNotEquals(null, result);
        // All returned roles should start with Zymewire
        for(String role : result){
            System.assert(role.startsWithIgnoreCase('Zymewire'), 'Role should start with Zymewire: ' + role);
        }
    }

    //Checking searchTeamRoles with blank search
    @isTest
    static void testSearchTeamRolesBlank(){
        Test.startTest();
        List<String> result = AccountTeamsController.searchTeamRoles('Zymewire', '');
        Test.stopTest();
        System.assertNotEquals(null, result);
    }

    //Checking searchTeamRoles with search text
    @isTest
    static void testSearchTeamRolesWithText(){
        Test.startTest();
        List<String> result = AccountTeamsController.searchTeamRoles('Zymewire', 'rep');
        Test.stopTest();
        System.assertNotEquals(null, result);
    }

    //Checking createAccountTeamMember success
    @isTest
    static void testCreateAccountTeamMember(){
        Account acc = [SELECT Id FROM Account WHERE Name = 'Test Account' LIMIT 1];
        User usr = [SELECT Id FROM User WHERE FirstName = 'Test' AND LastName = 'User' LIMIT 1];

        // Delete existing ATM first to avoid duplicate
        List<AccountTeamMember> existing = [SELECT Id FROM AccountTeamMember WHERE AccountId = :acc.Id AND UserId = :usr.Id];
        if(!existing.isEmpty()){
            delete existing;
        }

        Test.startTest();
        AccountTeamsController.createAccountTeamMember(
            acc.Id,
            usr.Id,
            'Sales Rep',
            'Read',
            'Read',
            'None'
        );
        Test.stopTest();

        List<AccountTeamMember> created = [SELECT Id, TeamMemberRole FROM AccountTeamMember WHERE AccountId = :acc.Id AND UserId = :usr.Id];
        System.assertEquals(1, created.size());
        System.assertEquals('Sales Rep', created[0].TeamMemberRole);
    }

    //Checking createAccountTeamMember exception
    @isTest
    static void testCreateAccountTeamMemberException(){
        Test.startTest();
        try{
            AccountTeamsController.createAccountTeamMember(
                null,
                null,
                'Sales Rep',
                'Read',
                'Read',
                'None'
            );
            System.assert(false, 'Exception not thrown');
        } catch (Exception e){
            System.assert(true);
        }
        Test.stopTest();
    }
}