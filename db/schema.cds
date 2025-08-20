using {managed} from '@sap/cds/common';

// Master table for Employee record
entity T_EMPLOYEE_MASTER : managed {
    key EMPLOYEE_ID         : String;
        FIRST_NAME          : String;
        LAST_NAME           : String;
        EMAIL               : String;
        DATE_OF_BIRTH       : Date;
        EMPLOYEE_STATUS_ID  : Association to EMPLOYEE_STATUS @assert.target;
        STATUS_CHANGED_DATE : Date;
}

// Static table to map Status ID with Status Name
entity EMPLOYEE_STATUS {
    key STATUS_ID   : String;
        STATUS_NAME : String;
}

// Qualification Table with association to Employee Master table on Employee ID field
entity T_EMPLOYEE_QUALIFICATIONS : managed {
    key QUALIFICATION_ID : UUID @cuid;
        EMPLOYEE_ID      : Association to one T_EMPLOYEE_MASTER;
        DEGREE           : String;
        UNIVERSITY       : String;
        GRADUATION_YEAR  : String;
}

// View created from the Employee Master and Employee Qualification table with join on Employee ID
entity V_EMPLOYEE as
    select from T_EMPLOYEE_MASTER as e
    inner join T_EMPLOYEE_QUALIFICATIONS as q
        on q.EMPLOYEE_ID.EMPLOYEE_ID = e.EMPLOYEE_ID
    {
        key e.EMPLOYEE_ID,
            e.FIRST_NAME,
            e.LAST_NAME,
            e.EMAIL,
            e.DATE_OF_BIRTH,
            q.DEGREE,
            q.UNIVERSITY,
            q.GRADUATION_YEAR,
            e.EMPLOYEE_STATUS_ID.STATUS_NAME as EMP_STATUS_NAME,
            e.STATUS_CHANGED_DATE
    };
