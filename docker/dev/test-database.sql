-- Runs once, when the local database is created. Tests erase this database, never the other one.
create database ellectroma_test;
\connect ellectroma_test
create schema laravel;
