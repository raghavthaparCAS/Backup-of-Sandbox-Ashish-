public with sharing class ActivityController {

    public class ActivityWrapper {
        @AuraEnabled public Id id;
        @AuraEnabled public String subject;
        @AuraEnabled public String status;
        @AuraEnabled public Date activityDate;
        @AuraEnabled public Datetime activityDatetime;
        @AuraEnabled public String brand;
        @AuraEnabled public String activityType; // 'Task', 'Event', 'Email'
        @AuraEnabled public String description;
        @AuraEnabled public String ownerName;
        @AuraEnabled public String whoName;
        @AuraEnabled public String fromAddress;
        @AuraEnabled public String toAddress;
        @AuraEnabled public Boolean isCurrentUser;
        @AuraEnabled public String ownerId;
        @AuraEnabled public String priority;
    }

    @AuraEnabled
    public static List<ActivityWrapper> getActivities(Id recordId, String brand) {

        List<ActivityWrapper> wrapperList = new List<ActivityWrapper>();
        Boolean showAll = String.isBlank(brand) || brand == 'Lumerate';

        List<Task> tasks;
        if (showAll) {
            tasks = [
                SELECT Id, Subject, Status, ActivityDate, Activity_Brand__c, Priority,
                       Description, OwnerId, Owner.Name, Who.Name, CreatedDate, TaskSubtype
                FROM Task
                WHERE AccountId = :recordId OR WhatId = :recordId OR WhoId = :recordId
                ORDER BY ActivityDate DESC NULLS LAST
                LIMIT 500
            ];
        } else {
            tasks = [
                SELECT Id, Subject, Status, ActivityDate, Activity_Brand__c, Priority,
                       Description, OwnerId, Owner.Name, Who.Name, CreatedDate, TaskSubtype
                FROM Task
                WHERE (AccountId = :recordId OR WhatId = :recordId OR WhoId = :recordId)
                  AND Activity_Brand__c = :brand
                ORDER BY ActivityDate DESC NULLS LAST
                LIMIT 500
            ];
        }

        Set<Id> emailTaskIds = new Set<Id>();
        for (Task t : tasks) {
            if (t.TaskSubtype == 'Email') {
                emailTaskIds.add(t.Id);
            }
        }

        Map<Id, EmailMessage> emailMessageMap = new Map<Id, EmailMessage>();
        if (!emailTaskIds.isEmpty()) {
            for (EmailMessage em : [SELECT ActivityId, FromAddress, ToAddress, Business_Unit__c 
                                    FROM EmailMessage 
                                    WHERE ActivityId IN :emailTaskIds]) {
                emailMessageMap.put(em.ActivityId, em);
            }
        }

        for (Task t : tasks) {
            ActivityWrapper w = new ActivityWrapper();
            w.id = t.Id;
            w.subject = t.Subject;
            w.activityDate = t.ActivityDate;
            w.activityDatetime = t.CreatedDate;
            w.description = t.Description;
            w.ownerName = t.Owner.Name;
            w.whoName = t.Who != null ? t.Who.Name : null;

            if (t.TaskSubtype == 'Email') {
                EmailMessage em = emailMessageMap.get(t.Id);
                if (!showAll && (em == null || em.Business_Unit__c != brand)) {
                    continue;
                }
                w.activityType = 'Email';
                w.brand = (em != null && String.isNotBlank(em.Business_Unit__c)) ? em.Business_Unit__c : t.Activity_Brand__c;
                w.fromAddress = em != null ? em.FromAddress : null;
                w.toAddress = em != null ? em.ToAddress : null;
                w.status = 'Completed';
                w.isCurrentUser = (t.OwnerId == UserInfo.getUserId());
                w.ownerId = t.OwnerId;
            } else {
                w.activityType = 'Task';
                w.brand = t.Activity_Brand__c;
                w.isCurrentUser = (t.OwnerId == UserInfo.getUserId());
                w.ownerId = t.OwnerId;
                w.priority = t.Priority;
                if (t.Status == 'Completed') {
                    w.status = 'Completed';
                } else if (t.ActivityDate != null && t.ActivityDate < Date.today()) {
                    w.status = 'Overdue';
                } else {
                    w.status = 'Upcoming';
                }
            }

            wrapperList.add(w);
        }

        List<Event> events;
        if (showAll) {
            events = [
                SELECT Id, Subject, StartDateTime, EndDateTime, ActivityDate,
                       Activity_Brand__c, Description, OwnerId, Owner.Name, Who.Name
                FROM Event
                WHERE AccountId = :recordId OR WhatId = :recordId OR WhoId = :recordId
                ORDER BY ActivityDate DESC NULLS LAST
                LIMIT 500
            ];
        } else {
            events = [
                SELECT Id, Subject, StartDateTime, EndDateTime, ActivityDate,
                       Activity_Brand__c, Description, OwnerId, Owner.Name, Who.Name
                FROM Event
                WHERE (AccountId = :recordId OR WhatId = :recordId OR WhoId = :recordId)
                  AND Activity_Brand__c = :brand
                ORDER BY ActivityDate DESC NULLS LAST
                LIMIT 500
            ];
        }

        for (Event e : events) {
            ActivityWrapper w = new ActivityWrapper();
            w.id = e.Id;
            w.subject = e.Subject;
            w.activityDate = e.ActivityDate;
            w.activityDatetime = e.StartDateTime;
            w.brand = e.Activity_Brand__c;
            w.activityType = 'Event';
            w.description = e.Description;
            w.ownerName = e.Owner.Name;
            w.whoName = e.Who != null ? e.Who.Name : null;
            w.isCurrentUser = (e.OwnerId == UserInfo.getUserId());
            w.ownerId = e.OwnerId;

            if (e.ActivityDate != null && e.ActivityDate < Date.today()) {
                w.status = 'Completed';
            } else {
                w.status = 'Upcoming';
            }

            wrapperList.add(w);
        }

        List<EmailMessage> emails;
        if (showAll) {
            emails = [
                SELECT Id, Subject, MessageDate, FromAddress, ToAddress,
                       Business_Unit__c, ActivityId
                FROM EmailMessage
                WHERE RelatedToId = :recordId
                   OR ParentId = :recordId
                ORDER BY MessageDate DESC NULLS LAST
                LIMIT 500
            ];
        } else {
            emails = [
                SELECT Id, Subject, MessageDate, FromAddress, ToAddress,
                       Business_Unit__c, ActivityId
                FROM EmailMessage
                WHERE (RelatedToId = :recordId OR ParentId = :recordId)
                  AND Business_Unit__c = :brand
                ORDER BY MessageDate DESC NULLS LAST
                LIMIT 500
            ];
        }

        for (EmailMessage em : emails) {
            if (em.ActivityId != null && emailTaskIds.contains(em.ActivityId)) {
                continue;
            }
            ActivityWrapper w = new ActivityWrapper();
            w.id = em.Id;
            w.subject = em.Subject;
            w.activityDate = em.MessageDate != null ? em.MessageDate.date() : null;
            w.activityDatetime = em.MessageDate;
            w.fromAddress = em.FromAddress;
            w.toAddress = em.ToAddress;
            w.activityType = 'Email';
            w.status = 'Completed';
            w.brand = em.Business_Unit__c;

            wrapperList.add(w);
        }

        // Sort all by activityDate descending
        wrapperList.sort(new ActivityDateComparator());

        return wrapperList;
    }

    // Custom comparator for descending date/time sort
    private class ActivityDateComparator implements Comparator<ActivityWrapper> {
        public Integer compare(ActivityWrapper a, ActivityWrapper b) {
            Date dateA = a.activityDate;
            Date dateB = b.activityDate;

            if (dateA == null && dateB == null) {
                return compareTime(a, b);
            }
            if (dateA == null) return 1;
            if (dateB == null) return -1;

            // Descending Date
            if (dateB > dateA) return 1;
            if (dateB < dateA) return -1;
            
            // Dates are exactly equal, compare time
            return compareTime(a, b);
        }
        
        private Integer compareTime(ActivityWrapper a, ActivityWrapper b) {
            Datetime timeA = a.activityDatetime;
            Datetime timeB = b.activityDatetime;
            
            if (timeA == null && timeB == null) return 0;
            if (timeA == null) return 1;
            if (timeB == null) return -1;
            
            // Descending Datetime
            if (timeB > timeA) return 1;
            if (timeB < timeA) return -1;
            
            return 0;
        }
    }

    @AuraEnabled
    public static void deleteActivity(Id activityId) {
        if (activityId == null) {
            throw new AuraHandledException('Activity ID is required.');
        }

        String prefix = String.valueOf(activityId).substring(0, 3);

        // Task key prefix: 00T
        if (prefix == '00T') {
            delete [SELECT Id FROM Task WHERE Id = :activityId LIMIT 1];
        }
        // Event key prefix: 00U
        else if (prefix == '00U') {
            delete [SELECT Id FROM Event WHERE Id = :activityId LIMIT 1];
        }
        // EmailMessage key prefix: 02s
        else if (prefix == '02s' || prefix == '02S') {
            delete [SELECT Id FROM EmailMessage WHERE Id = :activityId LIMIT 1];
        }
        else {
            throw new AuraHandledException('Unsupported activity type for deletion.');
        }
    }
}