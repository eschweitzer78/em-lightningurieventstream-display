public with sharing class LightningUriEventController {
    public class LightningUriEventRow {
        @AuraEnabled public Datetime eventDate;
        @AuraEnabled public Id recordId;
        @AuraEnabled public Id userId;
        @AuraEnabled public String username;
        @AuraEnabled public String operation;

        public LightningUriEventRow(LightningUriEvent e) {
            this.eventDate = e.EventDate;
            this.recordId = e.RecordId;
            this.userId = e.UserId;
            this.username = e.User.Name;
            this.operation = e.Operation;
        }
    }

    @AuraEnabled(cacheable=true)
    public static List<LightningUriEventRow> getEvents(Datetime startDateTime, Datetime endDateTime, Integer limitSize) {
        // Defaults: last 7 days, max 1000
        Datetime nowVal = Datetime.now();
        if (endDateTime == null) {
            endDateTime = nowVal;
        }
        if (startDateTime == null) {
            startDateTime = endDateTime.addDays(-7);
        }
        Integer cappedLimit = (limitSize == null || limitSize <= 0 || limitSize > 1000) ? 1000 : limitSize;

        // Guard if start > end swap to avoid empty results
        if (startDateTime > endDateTime) {
            Datetime tmp = startDateTime;
            startDateTime = endDateTime;
            endDateTime = tmp;
        }

        List<LightningUriEventRow> rows = new List<LightningUriEventRow>();
        for (LightningUriEvent e : [
            SELECT EventDate, RecordId, UserId, User.Name, Operation
            FROM LightningUriEvent
            WHERE EventDate >= :startDateTime AND EventDate <= :endDateTime
            ORDER BY EventDate DESC
            LIMIT :cappedLimit
        ]) {
            rows.add(new LightningUriEventRow(e));
        }
        return rows;
    }
}
