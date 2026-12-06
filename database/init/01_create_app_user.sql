-- ============================================================================
-- Tazivo Organic - Database Bootstrap Script
-- Target: Oracle Database Free 26ai (Connect as SYS or SYSTEM on FREEPDB1)
-- Purpose: Create dedicated application schema user TAZIVO_APP
-- Note: Replace password before production use or pass via environment script
-- ============================================================================

ALTER SESSION SET CONTAINER = FREEPDB1;

DECLARE
    v_ts_count   NUMBER;
    v_user_count NUMBER;
    v_sys_file   VARCHAR2(513);
    v_data_dir   VARCHAR2(513);
BEGIN
    SELECT COUNT(*) INTO v_ts_count
    FROM dba_tablespaces
    WHERE tablespace_name = 'USERS';

    IF v_ts_count = 0 THEN
        SELECT file_name INTO v_sys_file
        FROM dba_data_files
        WHERE tablespace_name = 'SYSTEM' AND ROWNUM = 1;

        v_data_dir := SUBSTR(v_sys_file, 1, INSTR(v_sys_file, '/', -1));
        EXECUTE IMMEDIATE 'CREATE TABLESPACE USERS DATAFILE ''' || v_data_dir || 'users01.dbf'' SIZE 100M AUTOEXTEND ON NEXT 50M MAXSIZE 2G';
    END IF;

    SELECT COUNT(*) INTO v_user_count
    FROM dba_users
    WHERE username = 'TAZIVO_APP';

    IF v_user_count = 0 THEN
        EXECUTE IMMEDIATE q'[
            CREATE USER TAZIVO_APP IDENTIFIED BY "TazivoApp26ai!"
            DEFAULT TABLESPACE USERS
            TEMPORARY TABLESPACE TEMP
            QUOTA UNLIMITED ON USERS
        ]';
    END IF;
END;
/

GRANT CONNECT, RESOURCE TO TAZIVO_APP;
GRANT CREATE VIEW, CREATE PROCEDURE, CREATE TRIGGER, CREATE SEQUENCE, CREATE TABLE TO TAZIVO_APP;
GRANT UNLIMITED TABLESPACE TO TAZIVO_APP;
