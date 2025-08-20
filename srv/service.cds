using {
    T_EMPLOYEE_MASTER,
    T_EMPLOYEE_QUALIFICATIONS,
    EMPLOYEE_STATUS,
    V_EMPLOYEE
} from '../db/schema';

service EmployeeService @(path: '/empsrv') {
    // Exposing entities from schema.cds as service
    entity Employee_Master         as projection on T_EMPLOYEE_MASTER;
    entity Employee_Qualifications as projection on T_EMPLOYEE_QUALIFICATIONS;
    entity Employee_Status         as projection on EMPLOYEE_STATUS;
    entity Employee_Details        as projection on V_EMPLOYEE;
    // Action to implement upload functionality
    action   uploadData(csv : LargeString) returns array of uploadLogs;
    // Action to remove obsolete records
    action   deleteOldRecords()            returns array of deleteLogs;
    // function to get user priviliges
    function getUserPrivileges()           returns privileges;

    // Return type for function getUserPriviliges
    type privileges {
        id      : String;
        email   : String;
        roles   : array of String;
        isAdmin : Boolean;
    };

    // Return type for action uploadData
    type uploadLogs {
        EMPLOYEE_ID : String;
        logged      : String;
        error       : String;
    };

    // Return type for action deleteOldRecords
    type deleteLogs {
        EMPLOYEE_ID         : String;
        STATUS_CHANGED_DATE : String;
        removed             : String;
        error               : String;
    };

}
